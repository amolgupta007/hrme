import { describe, it, expect } from "vitest";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

// Keeps the agent instruction files usable: short entry points, no dead links,
// no lost gotchas. Code comments and migrations cite gotchas by number.
const ROOT = resolve(__dirname, "../../../..");
const read = (p: string) => readFileSync(join(ROOT, p), "utf8");
const mdIn = (dir: string) =>
  readdirSync(join(ROOT, dir)).filter((f) => f.endsWith(".md")).map((f) => `${dir}/${f}`);

const areaDocs = mdIn("docs/agents");
const rules = mdIn(".claude/rules");

describe("agent context files", () => {
  it("keeps the always-loaded files short", () => {
    expect(read("AGENTS.md").split("\n").length).toBeLessThan(200);
    expect(read("CLAUDE.md").split("\n").length).toBeLessThan(40);
  });

  it("imports AGENTS.md from the tool-specific files", () => {
    expect(read("CLAUDE.md").startsWith("@AGENTS.md")).toBe(true);
    expect(read("GEMINI.md").startsWith("@AGENTS.md")).toBe(true);
  });

  it("keeps area docs under the size at which an agent stops reading them", () => {
    for (const f of areaDocs) expect(read(f).length, f).toBeLessThan(40_000);
  });

  it("lists every area doc in the AGENTS.md index", () => {
    const index = read("AGENTS.md");
    for (const f of areaDocs) expect(index, f).toContain(`(${f})`);
  });

  it("has no dead relative links", () => {
    const files = ["AGENTS.md", "apps/mobile/AGENTS.md", "supabase/AGENTS.md", ".github/copilot-instructions.md", ...areaDocs];
    for (const f of files) {
      for (const [, target] of read(f).matchAll(/\]\((?!https?:|#|mailto:)([^)\s#]+)/g)) {
        expect(existsSync(resolve(ROOT, dirname(f), target)), `${f} -> ${target}`).toBe(true);
      }
    }
  });

  it("points every path rule at a doc that exists", () => {
    expect(rules.length).toBeGreaterThan(0);
    for (const f of rules) {
      const src = read(f);
      expect(src.startsWith("---\npaths:\n"), f).toBe(true);
      const docs = [...src.matchAll(/`(docs\/agents\/[\w-]+\.md)`/g)].map((m) => m[1]);
      expect(docs.length, f).toBeGreaterThan(0);
      for (const d of docs) expect(existsSync(join(ROOT, d)), `${f} -> ${d}`).toBe(true);
    }
  });

  it("indexes every gotcha once, with no gaps, in the file that holds it", () => {
    const indexed = [...read("docs/agents/gotchas.md").matchAll(/^\| (\d+) \|.*\]\(([\w-]+\.md)\) \|$/gm)];
    const numbers = indexed.map((m) => Number(m[1]));
    expect(numbers.length).toBeGreaterThanOrEqual(102);
    expect(numbers).toEqual(numbers.map((_, i) => i + 1));
    for (const [, n, file] of indexed) {
      expect(read(`docs/agents/${file}`), `#${n} in ${file}`).toContain(`- **#${n}** `);
    }
    const defined = areaDocs.flatMap((f) => [...read(f).matchAll(/^- \*\*#(\d+)\*\* /gm)]);
    expect(defined.length).toBe(numbers.length);
  });
});
