import { describe, it, expect } from "vitest";
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { crc32, createZip } from "@/lib/reports/zip";
import {
  attachmentHeader, employeeReportFileName, safeFilePart, uniqueFileNames,
} from "@/lib/reports/employee-report-request";
import { readZip } from "./zip-reader";

const bytes = (s: string) => new TextEncoder().encode(s);

describe("crc32", () => {
  it("matches the standard check value", () => {
    expect(crc32(bytes("123456789"))).toBe(0xcbf43926);
    expect(crc32(new Uint8Array())).toBe(0);
  });
});

describe("createZip", () => {
  it("round-trips names (incl. non-ASCII) and contents", () => {
    const files = [
      { name: "Riya Desai - 021 - 2026-11-01 to 2026-11-30.pdf", data: bytes("%PDF-one") },
      { name: "Shreyā Kulkarni - 2026-11-01 to 2026-11-30.pdf", data: bytes("%PDF-two, longer body") },
      { name: "empty.pdf", data: new Uint8Array() },
    ];
    const out = readZip(createZip(files, new Date("2026-12-08T06:00:00Z")));
    expect(out.map((f) => f.name)).toEqual(files.map((f) => f.name));
    expect(out.map((f) => new TextDecoder().decode(f.data))).toEqual(["%PDF-one", "%PDF-two, longer body", ""]);
  });

  it("is a valid archive for the system unzip tool, when available", () => {
    let hasUnzip = true;
    try { execFileSync("unzip", ["-v"], { stdio: "ignore" }); } catch { hasUnzip = false; }
    if (!hasUnzip) return;
    const dir = mkdtempSync(join(tmpdir(), "zip-test-"));
    const path = join(dir, "t.zip");
    writeFileSync(path, createZip([{ name: "a b - 1.pdf", data: bytes("%PDF-x") }, { name: "c.pdf", data: bytes("y") }]));
    const listing = execFileSync("unzip", ["-t", path]).toString();
    expect(listing).toContain("No errors detected");
  });
});

describe("file names", () => {
  it("name - ID - period, ID left out when missing", () => {
    expect(employeeReportFileName({ name: "Riya Desai", employeeCode: "021" }, "2026-11-01", "2026-11-30", "pdf"))
      .toBe("Riya Desai - 021 - 2026-11-01 to 2026-11-30.pdf");
    expect(employeeReportFileName({ name: "Riya Desai", employeeCode: "  " }, "2026-11-01", "2026-11-30", "csv"))
      .toBe("Riya Desai - 2026-11-01 to 2026-11-30.csv");
  });

  it("strips characters file systems reject", () => {
    expect(safeFilePart('  A/B\\C:D*E?F"G<H>I|J  ')).toBe("A-B-C-D-E-F-G-H-I-J");
    expect(safeFilePart("...hidden")).toBe("hidden");
    expect(safeFilePart("   ")).toBe("Employee");
    expect(safeFilePart("x".repeat(200))).toHaveLength(80);
  });

  it("numbers repeated names so nothing is overwritten in the ZIP", () => {
    expect(uniqueFileNames(["A.pdf", "B.pdf", "a.pdf", "A.pdf"])).toEqual(["A.pdf", "B.pdf", "a (2).pdf", "A (3).pdf"]);
  });

  it("sends an ASCII fallback plus the exact UTF-8 name", () => {
    const h = attachmentHeader("Shreyā - 2026.pdf");
    expect(h).toBe(`attachment; filename="Shrey_ - 2026.pdf"; filename*=UTF-8''${encodeURIComponent("Shreyā - 2026.pdf")}`);
  });
});
