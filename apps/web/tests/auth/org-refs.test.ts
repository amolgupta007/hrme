import { describe, it, expect } from "vitest";
import { checkOrgRefs } from "@/lib/auth/org-refs";
import { createFakeSupabase } from "../helpers/fake-supabase";

const db = () => ({
  employees: [
    { id: "a1", org_id: "A" },
    { id: "a2", org_id: "A" },
    { id: "b1", org_id: "B" },
  ],
  departments: [{ id: "da", org_id: "A" }, { id: "db", org_id: "B" }],
});

describe("checkOrgRefs", () => {
  const sb = createFakeSupabase(db()) as any;

  it("accepts the org's own ids and ignores empty ones", async () => {
    expect(
      await checkOrgRefs(sb, "A", [
        { table: "employees", ids: ["a1", "a2", "a1", null, "", undefined], label: "Employee" },
        { table: "departments", ids: null, label: "Department" },
      ]),
    ).toBeNull();
  });

  it("rejects another org's id, even among valid ones", async () => {
    expect(await checkOrgRefs(sb, "A", [{ table: "employees", ids: ["a1", "b1"], label: "Employee" }])).toBe("Employee not found");
    expect(await checkOrgRefs(sb, "A", [{ table: "departments", ids: "db", label: "Department" }])).toBe("Department not found");
  });

  it("treats a failed read as an error", async () => {
    const broken: any = { from: () => broken, select: () => broken, in: () => broken, eq: async () => ({ data: null, error: { message: "down" } }) };
    expect(await checkOrgRefs(broken, "A", [{ table: "jobs", ids: "x", label: "Job" }])).toMatch(/Could not check/);
  });
});
