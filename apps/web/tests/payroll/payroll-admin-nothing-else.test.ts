import { describe, it, expect, vi, beforeEach } from "vitest";
import { createFakeSupabase, type FakeDb } from "../helpers/fake-supabase";

// Spec §8: a Payroll Admin gets payroll and NOTHING else.
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@vercel/functions", () => ({ waitUntil: vi.fn() }));
vi.mock("@clerk/nextjs/server", () => ({
  auth: vi.fn(async () => ({ userId: "c" })),
  clerkClient: vi.fn(async () => ({})),
}));
vi.mock("@/lib/resend", () => ({
  resend: { emails: { send: vi.fn(async () => ({ data: { id: "x" } })) } },
  FROM_EMAIL: "support@jambahr.com",
  NOREPLY_EMAIL: "noreply@jambahr.com",
  NOREPLY_EMAIL_FROM: "noreply@jambahr.com",
  FOUNDER_EMAIL_FROM: "amol@jambahr.com",
}));
vi.mock("@react-email/render", () => ({ render: vi.fn(async () => "<html/>") }));
vi.mock("@/lib/razorpayx", () => ({ createRazorpayXClient: vi.fn(), pingConnection: vi.fn() }));
vi.mock("@/lib/mobile/notify", () => ({
  notifyLeaveDecision: vi.fn(async () => {}),
  notifyApprovalPending: vi.fn(async () => {}),
}));

let db: FakeDb;
vi.mock("@/lib/supabase/server", () => ({ createAdminSupabase: () => createFakeSupabase(db) }));

let currentUser: any;
vi.mock("@/lib/current-user", () => ({
  getCurrentUser: vi.fn(async () => currentUser),
  isAdmin: (role: string) => role === "owner" || role === "admin",
  isManagerOrAbove: (role: string) => ["owner", "admin", "manager"].includes(role),
}));

import { addEmployee } from "../../src/actions/employees";
import { approveLeave } from "../../src/actions/leaves";
import { connectRazorpayX } from "../../src/actions/razorpayx-credentials";
import { updateOrgProfile } from "../../src/actions/settings";
import { initiateOwnershipTransfer } from "../../src/actions/ownership";

const ORG = "org-a";
const PA = "e-pa";
const paUser = { orgId: ORG, employeeId: PA, role: "employee", payrollGrant: "manage", plan: "business", clerkUserId: "c" };
const snapshot = () => JSON.stringify(db);

beforeEach(() => {
  vi.clearAllMocks();
  currentUser = paUser;
  db = {
    organizations: [{ id: ORG, name: "Acme", max_employees: 500, settings: {} }],
    employees: [{ id: PA, org_id: ORG, first_name: "Pay", last_name: "Roll", email: "pa@x.test", role: "employee", status: "active", payroll_access: "manage" }],
    leave_requests: [{ id: "lr-1", org_id: ORG, employee_id: "e-2", status: "pending", days: 1 }],
    razorpayx_credentials: [],
    ownership_transfers: [],
  };
});

const cases: Array<[string, string, () => Promise<{ success: boolean }>]> = [
  ["addEmployee", "Only admins can add employees", () => addEmployee({ first_name: "New", last_name: "Hire", email: "new@x.test", role: "employee", employment_type: "full_time" } as any)],
  ["approveLeave", "Only managers can approve leave", () => approveLeave("lr-1")],
  ["connectRazorpayX", "Only admins can connect RazorpayX", () => connectRazorpayX({ key_id: "rzp_test_x", key_secret: "s", webhook_secret: "w", account_id: "acc", account_number: "1234", is_test_mode: true } as any)],
  ["updateOrgProfile", "Only admins can update org settings", () => updateOrgProfile({ name: "Hijacked" } as any)],
  ["initiateOwnershipTransfer", "Only the owner can transfer ownership", () => initiateOwnershipTransfer({ email: "pa@x.test" })],
];

describe("a Payroll Admin gets nothing outside payroll", () => {
  it.each(cases)("%s is refused and the DB is unchanged", async (_name, error, call) => {
    const before = snapshot();
    const res = await call();
    expect(res).toEqual({ success: false, error });
    expect(snapshot()).toBe(before);
  });
});
