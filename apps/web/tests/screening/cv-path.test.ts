import { describe, it, expect } from "vitest";
import { isCvPath } from "@/lib/screening/ingest";

describe("isCvPath", () => {
  it("allows the CV upload folders", () => {
    for (const p of ["cv/A/x.pdf", "indeed/A/y.pdf", "applications/1-z.docx"]) expect(isCvPath(p, "A")).toBe(true);
  });
  it("refuses other companies' files and private documents", () => {
    for (const p of ["cv/B/x.pdf", "B/payslip.pdf", "A/contract.pdf", "applications/../B/x.pdf", "applications/%2e%2e/B/x.pdf"])
      expect(isCvPath(p, "A")).toBe(false);
  });
});
