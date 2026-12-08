import { describe, expect, it } from "vitest";
import { buildMePayload } from "@/lib/mobile/me-payload";

const user = {
  orgId: "org-1",
  orgName: "Acme",
  role: "employee" as const,
  plan: "business" as const,
};

const employeeRow = {
  id: "emp-1",
  first_name: "Priya",
  last_name: "Sharma",
  email: "priya@acme.in",
  phone: "+919812345678",
  employment_type: "full_time",
};

const membershipRows = [
  { org_id: "org-1", role: "employee", organizations: { id: "org-1", name: "Acme" } },
  { org_id: "org-2", role: "owner", organizations: { id: "org-2", name: null } },
];

describe("buildMePayload", () => {
  it("maps snake_case rows to the MobileMeResponse contract", () => {
    const payload = buildMePayload(user, employeeRow, membershipRows);
    expect(payload).toEqual({
      orgId: "org-1",
      orgName: "Acme",
      role: "employee",
      plan: "business",
      payrollAccess: null,
      employee: {
        id: "emp-1",
        firstName: "Priya",
        lastName: "Sharma",
        email: "priya@acme.in",
        phone: "+919812345678",
        employmentType: "full_time",
      },
      memberships: [
        { orgId: "org-1", orgName: "Acme", role: "employee" },
        { orgId: "org-2", orgName: "your organisation", role: "owner" },
      ],
      attendance: {
        enabled: false,
        locationPunch: { enabled: false, mode: "optional" },
      },
    });
  });

  it("passes the effective payroll access through, defaulting to null", () => {
    expect(buildMePayload({ ...user, payrollAccess: "manage" }, null, []).payrollAccess).toBe("manage");
    expect(buildMePayload(user, null, []).payrollAccess).toBeNull();
  });

  describe("attendance capabilities", () => {
    it("advertises location punch only when attendance itself is on", () => {
      // Guards the client against prompting for location permission for a
      // module the org can't even use.
      const on = buildMePayload({ ...user, attendanceEnabled: true }, null, [], {
        enabled: true,
        mode: "required",
        defaultRadiusM: 200,
      });
      expect(on.attendance).toEqual({
        enabled: true,
        locationPunch: { enabled: true, mode: "required" },
      });

      const attendanceOff = buildMePayload({ ...user, attendanceEnabled: false }, null, [], {
        enabled: true,
        mode: "required",
        defaultRadiusM: 200,
      });
      expect(attendanceOff.attendance.locationPunch.enabled).toBe(false);
    });

    it("defaults to the feature being off when no settings are supplied", () => {
      const payload = buildMePayload({ ...user, attendanceEnabled: true }, null, []);
      expect(payload.attendance).toEqual({
        enabled: true,
        locationPunch: { enabled: false, mode: "optional" },
      });
    });
  });

  it("passes a null employee through", () => {
    expect(buildMePayload(user, null, membershipRows).employee).toBeNull();
  });

  it("preserves membership order (oldest first, as queried)", () => {
    const payload = buildMePayload(user, null, [...membershipRows].reverse());
    expect(payload.memberships.map((m) => m.orgId)).toEqual(["org-2", "org-1"]);
  });
});
