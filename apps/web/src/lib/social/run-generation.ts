// Plain module, NOT "use server" (gotcha #85): it spends AI credit and does no
// permission check. Callers authenticate first.
import type { ActionResult } from "@/types";
import { createAdminSupabase } from "@/lib/supabase/server";
import { generateDraft } from "@/lib/social/anthropic";
import { renderAndUpload } from "@/lib/social/image-gen";
import { pickNextTheme, getRecentCaptionsForTheme, markThemeUsed } from "@/lib/social/themes";
import type { SocialPost } from "@/lib/social/types";

interface RunGenerationInput {
  themeId?: string;
  triggeredBy: "cron" | "manual";
}

/**
 * Shared orchestration used by both manualGenerate (action) and the
 * social-agent-generate cron route. Authentication is the caller's
 * responsibility.
 */
export async function runGeneration(
  input: RunGenerationInput,
): Promise<ActionResult<SocialPost>> {
  const supabase = createAdminSupabase();
  const startedAt = new Date();

  const runInsert = await supabase
    .from("social_agent_runs")
    .insert({ triggered_by: input.triggeredBy })
    .select("id")
    .single();
  if (runInsert.error) {
    return { success: false, error: `Run insert failed: ${runInsert.error.message}` };
  }
  const runId = runInsert.data.id as string;

  const errors: Array<{ step: string; message: string }> = [];

  const recordError = (step: string, message: string) => {
    errors.push({ step, message });
  };

  const finalize = async (
    finalResult: ActionResult<SocialPost>,
    draftsGenerated: number,
  ) => {
    await supabase
      .from("social_agent_runs")
      .update({
        drafts_generated: draftsGenerated,
        errors: errors.length > 0 ? errors : null,
        duration_ms: Date.now() - startedAt.getTime(),
        finished_at: new Date().toISOString(),
      })
      .eq("id", runId);
    return finalResult;
  };

  let theme;
  if (input.themeId) {
    const fetched = await supabase
      .from("social_themes")
      .select("*")
      .eq("id", input.themeId)
      .single();
    if (fetched.error || !fetched.data) {
      recordError("pickTheme", fetched.error?.message ?? "Theme not found");
      return finalize({ success: false, error: "Theme not found" }, 0);
    }
    theme = fetched.data;
  } else {
    const next = await pickNextTheme();
    if (!next.success) {
      recordError("pickTheme", next.error);
      return finalize({ success: false, error: next.error }, 0);
    }
    theme = next.data;
  }

  const recent = await getRecentCaptionsForTheme(theme.id);
  const recentCaptions = recent.success ? recent.data : [];

  const draft = await generateDraft({
    theme: theme as never,
    recentCaptions,
  });
  if (!draft.success) {
    recordError("generateDraft", draft.error);
    return finalize({ success: false, error: draft.error }, 0);
  }

  const insert = await supabase
    .from("social_posts")
    .insert({
      status: "pending_approval",
      platform: "linkedin",
      theme_id: theme.id,
      caption: draft.data.caption,
      hashtags: draft.data.hashtags,
      image_prompt: draft.data.imagePrompt,
      image_alt_text: draft.data.imageAltText,
      generated_by_run_id: runId,
    })
    .select("*")
    .single();

  if (insert.error || !insert.data) {
    recordError("insertPost", insert.error?.message ?? "insert failed");
    return finalize(
      { success: false, error: insert.error?.message ?? "insert failed" },
      0,
    );
  }
  const postId = insert.data.id as string;

  const render = await renderAndUpload({ postId, prompt: draft.data.imagePrompt });
  if (!render.success) {
    recordError("renderImage", render.error);
    // Keep the post so the founder can manually regenerate the image
    await supabase
      .from("social_posts")
      .update({ error_message: `Image render failed: ${render.error}` })
      .eq("id", postId);
    return finalize({ success: true, data: insert.data as SocialPost }, 1);
  }

  const finalPost = await supabase
    .from("social_posts")
    .update({ image_url: render.data.publicUrl })
    .eq("id", postId)
    .select("*")
    .single();

  if (finalPost.error || !finalPost.data) {
    recordError("updateImageUrl", finalPost.error?.message ?? "update failed");
    return finalize({ success: true, data: insert.data as SocialPost }, 1);
  }

  await markThemeUsed(theme.id);

  return finalize({ success: true, data: finalPost.data as SocialPost }, 1);
}
