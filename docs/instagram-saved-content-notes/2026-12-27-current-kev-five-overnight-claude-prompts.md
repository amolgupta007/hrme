# Five overnight coding-agent prompts during Claude's 2x holiday usage window

- Creator: @current.kev
- Original: https://www.instagram.com/reel/DhcEHauhykq/ (posted 2026-12-26)
- Collection: AI Coding & Claude Tools
- Processed: 2026-12-27
- Verification: partly_true (see below)

## What the reel teaches

The idea: while Claude usage is temporarily doubled, leave a coding agent one
large, well-scoped job overnight instead of letting the extra allowance lapse.
Five job shapes are suggested, each framed with a forcing premise so the agent
keeps digging rather than stopping at the first plausible answer:

1. **Performance hunt.** Tell the agent a colleague is sure a very large
   runtime/startup speedup is hiding in the codebase and ask it to find and
   prove it. The creator reports this produced dozens of PRs on his app and a
   big cut in onboarding image size (anecdote, not independently checkable).
2. **Pre-launch bug swarm.** Frame it as a launch to a very large audience
   tomorrow; ask for every bug across devices/platforms before users hit them.
   Creator reports a few dozen small bugs found before an Android release
   (anecdote).
3. **Competitor-complaint mining.** Pull competitors' 1- and 2-star store
   reviews, cluster them into the top complaints, then either fix the same
   problem in your app on its own branch/PR, or — if you already solve it —
   draft store screenshot copy using the words reviewers themselves used.
4. **Test-suite purge.** Ask the agent to remove slow, flaky, low-value tests.
   Creator reports CI time dropping from about six minutes to about one
   (anecdote).
5. **Day-two retention checklist.** Design a 3–5 step getting-started checklist
   that deliberately leaves something unfinished, giving new users a reason to
   return the next day.

## How to run these safely (added context)

- Give the agent a branch/PR workflow, never direct commits to main, and
  review every PR before merging; an overnight run can produce many plausible
  but wrong changes (especially the test purge — deleted tests can hide real
  regressions, so require a justification per deletion and keep coverage of
  critical paths).
- State the acceptance evidence you want in the prompt: before/after timings
  for performance claims, failing-then-passing tests for bug fixes, the review
  clusters behind competitor fixes.
- Cap the run (time, tokens, number of PRs) and tell it to stop and summarise
  rather than guess when blocked.
- The competitor-review job needs a lawful way to read store reviews (store
  consoles/APIs or manual export); do not scrape against store terms.

## Verification (checked 2026-12-27)

- Core claim verified: Anthropic's own announcement says eligible paid plans
  (Pro, Max, Ultra, Team, seat-based Enterprise) get up to twice the usage
  from 21 December until 3 January at 4 p.m. PT, automatically, for accounts
  (or organisations) created before 21 December at 10 a.m. PT.
  Source: https://www.anthropic.com/claude-opus-5-6-and-sonnet-5-6
- Corrections/caveats the reel omits: it is "up to" 2x on eligible paid plans
  only (not free accounts or API usage), eligibility depends on account age,
  and the end is 3 January 4 p.m. PT, which is 4 January 5:30 a.m. IST — so
  the last usable night in India is 3–4 January, not the night of 4 January.
- The creator's result numbers (PR counts, image-size and CI improvements,
  bugs found) are personal anecdotes with no public source; treat them as
  motivation, not expected outcomes.

## Worth acting on

If on an eligible plan, pick one job per night before the window closes —
the bug swarm and competitor-complaint mining are the lowest-risk, highest
signal options for an app nearing launch; the test purge needs the tightest
review.
