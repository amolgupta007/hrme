import { describe, it, expect, vi } from "vitest";
import { syncEmployeeAuthIdentifiers } from "@/lib/clerk/provision-phone-user";
import { loginBelongsOnlyTo } from "@/lib/clerk/login-scope";
import { verifiedIdentifiers } from "@/lib/auth/verified-identifiers";
import { createFakeSupabase } from "../helpers/fake-supabase";

const PHONE = "+919876543210";

function client(match: { byEmail?: boolean } = {}) {
  return {
    users: {
      getUserList: vi.fn(async (q: any) => ({ data: q.emailAddress && match.byEmail ? [{ id: "victim" }] : [] })),
      createUser: vi.fn(async () => ({ id: "new" })),
      getUser: vi.fn(async () => ({ emailAddresses: [{ emailAddress: "owner@b.com" }], phoneNumbers: [] })),
    },
    phoneNumbers: { createPhoneNumber: vi.fn() },
    emailAddresses: { createEmailAddress: vi.fn() },
  };
}
const base = { email: "owner@b.com", phoneE164: PHONE, role: "employee" as const };

describe("syncEmployeeAuthIdentifiers", () => {
  it("never adds a phone to a login it only found by email", async () => {
    const c = client({ byEmail: true });
    const res = await syncEmployeeAuthIdentifiers(c as any, { ...base, mayAttach: true });
    expect(res.clerkUserId).toBe("victim");
    expect(c.phoneNumbers.createPhoneNumber).not.toHaveBeenCalled();
  });

  it("does not add to a linked login unless the caller proved it may", async () => {
    const c = client();
    await syncEmployeeAuthIdentifiers(c as any, { ...base, existingClerkUserId: "u1" });
    expect(c.phoneNumbers.createPhoneNumber).not.toHaveBeenCalled();
  });

  it("still adds a missing phone to the company's own login", async () => {
    const c = client();
    const res = await syncEmployeeAuthIdentifiers(c as any, { ...base, existingClerkUserId: "u1", mayAttach: true });
    expect(res.addedPhone).toBe(true);
    expect(c.phoneNumbers.createPhoneNumber).toHaveBeenCalledWith({ userId: "u1", phoneNumber: PHONE, verified: true });
  });

  it("still creates a new login with both identifiers", async () => {
    const res = await syncEmployeeAuthIdentifiers(client() as any, base);
    expect(res).toMatchObject({ clerkUserId: "new", created: true, addedEmail: true, addedPhone: true });
  });
});

describe("loginBelongsOnlyTo", () => {
  const run = (rows: any[], groups: any[] = []) =>
    loginBelongsOnlyTo(createFakeSupabase({ employees: rows, org_group_memberships: groups }) as any, "u", "A");
  const row = (org_id: string, status = "active") => ({ clerk_user_id: "u", org_id, status });

  it("allows a login used only by this company", async () => expect(await run([row("A")])).toBe(true));
  it("refuses a login another company also uses", async () => expect(await run([row("A"), row("B")])).toBe(false));
  it("refuses a login this company is not linked to", async () => expect(await run([row("B")])).toBe(false));
  it("ignores a past job elsewhere", async () => expect(await run([row("A"), row("B", "terminated")])).toBe(true));
  it("allows companies in the same group", async () =>
    expect(await run([row("A"), row("B")], [{ org_id: "A", group_id: "g" }, { org_id: "B", group_id: "g" }])).toBe(true));
});

describe("verifiedIdentifiers", () => {
  const v = (status?: string) => (status ? { status } : null);
  it("ignores addresses the person has not verified", () => {
    expect(
      verifiedIdentifiers({
        emailAddresses: [{ emailAddress: "ceo@b.com", verification: v("unverified") }, { emailAddress: "x@b.com", verification: null }],
        phoneNumbers: [{ phoneNumber: PHONE, verification: v("verified") }],
      }),
    ).toEqual({ email: null, phone: PHONE });
  });
  it("prefers the verified primary address", () => {
    expect(
      verifiedIdentifiers({
        primaryEmailAddress: { emailAddress: "me@a.com", verification: v("verified") },
        emailAddresses: [{ emailAddress: "old@a.com", verification: v("verified") }],
      }).email,
    ).toBe("me@a.com");
  });
});
