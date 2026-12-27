import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

// Session replay once shipped with masking off, on screens that show salaries
// and ID numbers.
describe("Sentry session replay", () => {
  const src = readFileSync(resolve(__dirname, "../../sentry.client.config.ts"), "utf8");
  it.each(["maskAllText", "maskAllInputs", "blockAllMedia"])("%s is on", (option) => {
    expect(src).toMatch(new RegExp(`${option}: true`));
    expect(src).not.toMatch(new RegExp(`${option}: false`));
  });
});
