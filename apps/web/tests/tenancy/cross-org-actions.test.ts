import { describe, it, expect, vi, beforeEach } from "vitest";
import { createFakeSupabase, type FakeDb } from "../helpers/fake-supabase";

// An admin of org A passes ids that belong to org B. Nothing in B may change,
// and nothing of B's may be linked into A.

let db: FakeDb;
const clerk = vi.hoisted(() => ({ getUserList: vi.fn(), createUser: vi.fn(), getUser: vi.fn() }));

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/headers", () => ({ cookies: () => ({ get: () => undefined }), headers: () => new Headers() }));
vi.mock("@vercel/functions", () => ({ waitUntil: (p: Promise<unknown>) => p }));
vi.mock("@clerk/nextjs/server", () => ({
  auth: () => ({ userId: "attacker" }),
  clerkClient: async () => ({ users: clerk, phoneNumbers: { createPhoneNumber: vi.fn() }, emailAddresses: { createEmailAddress: vi.fn() } }),
}));
vi.mock("@/lib/supabase/server", () => ({ createAdminSupabase: () => createFakeSupabase(db) }));
vi.mock("@/lib/resend", () => ({ resend: { emails: { send: vi.fn() } }, FROM_EMAIL: "x", NOREPLY_EMAIL: "x" }));
vi.mock("@/lib/indeed/sync", () => ({ maybePushJobToIndeed: vi.fn(), pushJobToIndeed: vi.fn() }));
vi.mock("@/lib/screening/ingest", () => ({ ingestCv: vi.fn() }));

const user = {
  orgId: ORG("a"), clerkUserId: "attacker", employeeId: ID("a", 1), role: "admin", plan: "custom",
  customFeatures: ["training", "hire", "payroll", "documents"], jambaHireEnabled: true,
};
function ORG(o: "a" | "b") { return `${o === "a" ? "aaaaaaaa" : "bbbbbbbb"}-0000-4000-8000-000000000000`; }
function ID(o: "a" | "b", n: number) { return `${o === "a" ? "aaaaaaaa" : "bbbbbbbb"}-0000-4000-8000-00000000000${n}`; }

vi.mock("@/lib/current-user", () => ({
  getCurrentUser: async () => user,
  getOrgContext: async () => ({ orgId: user.orgId, clerkUserId: user.clerkUserId }),
  isAdmin: (r: string) => r === "admin" || r === "owner",
  isManagerOrAbove: () => true,
}));
vi.mock("@/lib/jambahire-access", () => ({ assertJambaHireAccess: async () => ({ user }) }));

const B = { employee: ID("b", 1), job: ID("b", 2), application: ID("b", 3), course: ID("b", 4), candidate: ID("b", 5) };

beforeEach(() => {
  vi.clearAllMocks();
  clerk.getUserList.mockResolvedValue({ data: [{ id: "attacker" }] });
  db = {
    organizations: [{ id: user.orgId, name: "A", max_employees: 50, settings: { jambahire_enabled: true } }, { id: ORG("b"), name: "B" }],
    employees: [
      { id: user.employeeId, org_id: user.orgId, role: "admin", status: "active", clerk_user_id: "attacker" },
      { id: B.employee, org_id: ORG("b"), role: "owner", status: "active", clerk_user_id: "owner-b", first_name: "Bee" },
    ],
    jobs: [{ id: B.job, org_id: ORG("b"), title: "Secret role", status: "draft" }],
    applications: [{ id: B.application, org_id: ORG("b"), job_id: B.job, candidate_id: B.candidate, stage: "applied" }],
    candidates: [{ id: B.candidate, org_id: ORG("b"), name: "Candidate" }],
    training_courses: [{ id: B.course, org_id: ORG("b"), title: "Secret course" }],
    job_screening_criteria: [{ job_id: B.job, org_id: ORG("b"), top_k: 5 }],
    candidate_referrals: [{ application_id: B.application, org_id: ORG("b"), status: "in_review" }],
  };
});

describe("an admin of one company cannot reach another", () => {
  it("updateEmployee leaves the other company's login link alone", async () => {
    const { updateEmployee } = await import("@/actions/employees");
    const res = await updateEmployee(B.employee, {
      firstName: "X", lastName: "Y", email: "x@a.com", phone: "+919876543210", dateOfJoining: "2026-01-01",
      employmentType: "full_time", role: "employee",
    } as any);
    expect(res).toEqual({ success: false, error: "Employee not found" });
    expect(db.employees[1]).toMatchObject({ clerk_user_id: "owner-b", first_name: "Bee", role: "owner" });
    expect(clerk.getUserList).not.toHaveBeenCalled();
  });

  it("createOffer refuses the other company's application", async () => {
    const { createOffer } = await import("@/actions/hire");
    const res = await createOffer({ application_id: B.application, ctc: 1, joining_date: "2026-01-01", role_title: "x" });
    expect(res).toEqual({ success: false, error: "Application not found" });
    expect(db.offers ?? []).toHaveLength(0);
  });

  it("an offer already pointing at another company cannot hire their candidate", async () => {
    db.offers = [{ id: "o", org_id: user.orgId, application_id: B.application, offer_token: "t", status: "sent" }];
    const { respondToOffer } = await import("@/actions/hire");
    await respondToOffer("t", "accepted");
    expect(db.applications[0].stage).toBe("applied");
  });

  it("bulkUpdateApplicationStage changes nothing", async () => {
    const { bulkUpdateApplicationStage } = await import("@/actions/hire");
    expect((await bulkUpdateApplicationStage([B.application], "rejected")).success).toBe(false);
    expect(db.applications[0].stage).toBe("applied");
    expect(db.candidate_referrals[0].status).toBe("in_review");
  });

  it("scheduleInterview refuses the other company's application", async () => {
    const { scheduleInterview } = await import("@/actions/hire");
    const res = await scheduleInterview({
      application_id: B.application, interviewer_id: user.employeeId, scheduled_at: "2026-01-01T10:00:00Z", duration_minutes: 30, interview_type: "video",
    });
    expect(res.success).toBe(false);
    expect(db.interview_schedules ?? []).toHaveLength(0);
  });

  it("upsertScreeningCriteria does not overwrite the other company's row", async () => {
    const { upsertScreeningCriteria } = await import("@/actions/screening");
    const res = await upsertScreeningCriteria(B.job, { must_haves: [], nice_to_haves: [], top_k: 20 });
    expect(res).toEqual({ success: false, error: "Job not found" });
    expect(db.job_screening_criteria[0]).toMatchObject({ org_id: ORG("b"), top_k: 5 });
  });

  it("enrollEmployees refuses foreign courses and employees", async () => {
    vi.doMock("@/config/plans", async (orig) => ({ ...(await orig<object>()), hasFeature: () => true }));
    const { enrollEmployees } = await import("@/actions/training");
    expect(await enrollEmployees(B.course, [user.employeeId])).toEqual({ success: false, error: "Course not found" });
    db.training_courses.push({ id: ID("a", 9), org_id: user.orgId });
    expect(await enrollEmployees(ID("a", 9), [B.employee])).toEqual({ success: false, error: "Employee not found" });
    expect(db.training_enrollments ?? []).toHaveLength(0);
  });
});

describe("assistant conversations", () => {
  it("cannot be written to by anyone but their owner", async () => {
    db.assistant_conversations = [{ id: "c", org_id: ORG("b"), user_employee_id: B.employee }];
    const { getOrCreateConversation } = await import("@/lib/assistant/persistence");
    expect(await getOrCreateConversation({ conversationId: "c", orgId: user.orgId, userEmployeeId: user.employeeId })).toBeNull();
    expect(await getOrCreateConversation({ conversationId: "c", orgId: ORG("b"), userEmployeeId: B.employee })).toEqual({ id: "c", isNew: false });
  });
});

describe("cron routes", () => {
  it("reject everyone when the secret is not set", async () => {
    const { isCronRequest } = await import("@/lib/auth/cron-auth");
    const req = (v: string) => new Request("http://x", { headers: { authorization: v } });
    vi.stubEnv("CRON_SECRET", "");
    expect(isCronRequest(req("Bearer undefined"))).toBe(false);
    expect(isCronRequest(req("Bearer "))).toBe(false);
    vi.stubEnv("CRON_SECRET", "s3cret");
    expect(isCronRequest(req("Bearer s3cret"))).toBe(true);
    vi.unstubAllEnvs();
  });
});
