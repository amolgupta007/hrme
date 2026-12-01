import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { createFakeSupabase, type FakeDb } from "../helpers/fake-supabase";

const batches: any[][] = [];
let batchError: unknown = null;
vi.mock("@/lib/resend", () => ({
  FROM_EMAIL: "support@jambahr.com",
  resend: {
    batch: {
      send: vi.fn(async (msgs: any[]) => {
        batches.push(msgs);
        return { data: batchError ? null : {}, error: batchError };
      }),
    },
  },
}));
const pushed: any[] = [];
vi.mock("@/lib/mobile/push", () => ({
  sendPush: vi.fn(async (_sb: any, ids: string[], msg: any) => {
    pushed.push({ ids, msg });
  }),
}));

import {
  activeRecipients,
  documentUrl,
  notifyDocumentPublished,
  shouldNotifyOnUpload,
} from "../../src/lib/documents/notify";

const ORG = "org-a";
const OTHER_ORG = "org-b";
const DOC = "doc-1";

function seed(overrides: Record<string, any> = {}): FakeDb {
  return {
    organizations: [
      { id: ORG, name: "Medialoop " },
      { id: OTHER_ORG, name: "Other" },
    ],
    documents: [
      {
        id: DOC,
        org_id: ORG,
        name: "Workplace Conduct Policy",
        category: "policy",
        space: "company_wide",
        is_company_wide: true,
        requires_acknowledgment: true,
        ack_method: "type_name",
        uploaded_by: "e-admin",
        notified_at: null,
        ...overrides,
      },
    ],
    employees: [
      { id: "e-admin", org_id: ORG, first_name: "Sakshi", email: "sakshi@x.in", status: "active" },
      { id: "e-1", org_id: ORG, first_name: "Prem", email: "prem@x.in", status: "active" },
      { id: "e-leave", org_id: ORG, first_name: "Saee", email: "saee@x.in", status: "on_leave" },
      { id: "e-phone", org_id: ORG, first_name: "Santosh", email: null, status: "active" },
      { id: "e-gone", org_id: ORG, first_name: "Old", email: "old@x.in", status: "terminated" },
      { id: "e-inactive", org_id: ORG, first_name: "Idle", email: "idle@x.in", status: "inactive" },
      { id: "e-other", org_id: OTHER_ORG, first_name: "Stranger", email: "s@other.in", status: "active" },
    ],
    notifications: [],
  };
}

beforeEach(() => {
  batches.length = 0;
  pushed.length = 0;
  batchError = null;
  process.env.RESEND_API_KEY = "test-key";
});
afterEach(() => {
  delete process.env.RESEND_API_KEY;
});

describe("shouldNotifyOnUpload", () => {
  it("only fires for company-wide documents that need acknowledgement, when ticked", () => {
    expect(shouldNotifyOnUpload({ space: "company_wide", requiresAck: true, notifyFlag: true })).toBe(true);
    expect(shouldNotifyOnUpload({ space: "company_wide", requiresAck: true, notifyFlag: false })).toBe(false);
    expect(shouldNotifyOnUpload({ space: "company_wide", requiresAck: false, notifyFlag: true })).toBe(false);
    expect(shouldNotifyOnUpload({ space: "personal", requiresAck: true, notifyFlag: true })).toBe(false);
    expect(shouldNotifyOnUpload({ space: "owner_vault", requiresAck: true, notifyFlag: true })).toBe(false);
  });
});

describe("activeRecipients / documentUrl", () => {
  it("keeps active and on-leave staff, drops terminated and inactive", () => {
    const ids = activeRecipients(seed().employees as { id: string; status: string | null }[]).map((e) => e.id);
    expect(ids).toContain("e-leave");
    expect(ids).not.toContain("e-gone");
    expect(ids).not.toContain("e-inactive");
  });

  it("links straight to the document", () => {
    expect(documentUrl("abc")).toBe("https://jambahr.com/dashboard/documents?doc=abc");
  });
});

describe("notifyDocumentPublished", () => {
  it("notifies every active employee in the org, uploader included, and emails those with an address", async () => {
    const db = seed();
    const res = await notifyDocumentPublished(createFakeSupabase(db), { orgId: ORG, documentId: DOC });

    expect(res).toEqual({ status: "notified", notified: 4, emailed: 3 });

    const rows = db.notifications;
    expect(rows.map((r) => r.employee_id).sort()).toEqual(["e-1", "e-admin", "e-leave", "e-phone"]);
    expect(rows.every((r) => r.type === "doc_ack" && r.org_id === ORG)).toBe(true);
    expect(rows[0].data).toEqual({ documentId: DOC });
    expect(rows[0].body).toContain("Workplace Conduct Policy");

    expect(pushed).toHaveLength(1);
    expect(pushed[0].ids.sort()).toEqual(["e-1", "e-admin", "e-leave", "e-phone"]);

    const sent = batches.flat();
    expect(sent.map((m) => m.to).sort()).toEqual(["prem@x.in", "saee@x.in", "sakshi@x.in"]);
    expect(sent[0].subject).toBe("Action needed: read and acknowledge “Workplace Conduct Policy”");
    expect(sent[0].react.props.documentUrl).toBe(documentUrl(DOC));
    expect(sent[0].react.props.orgName).toBe("Medialoop");
    expect(sent[0].react.props.ackMethod).toBe("type_name");

    expect(db.documents[0].notified_at).toBeTruthy();
  });

  it("sends only once", async () => {
    const db = seed();
    const sb = createFakeSupabase(db);
    await notifyDocumentPublished(sb, { orgId: ORG, documentId: DOC });
    const again = await notifyDocumentPublished(sb, { orgId: ORG, documentId: DOC });

    expect(again).toEqual({ status: "already_notified" });
    expect(db.notifications).toHaveLength(4);
    expect(batches).toHaveLength(1);
  });

  it("never reaches across orgs", async () => {
    const db = seed();
    const res = await notifyDocumentPublished(createFakeSupabase(db), { orgId: OTHER_ORG, documentId: DOC });
    expect(res).toEqual({ status: "not_found" });
    expect(db.notifications).toHaveLength(0);
    expect(db.documents[0].notified_at).toBeNull();
  });

  it("does nothing for documents that don't need acknowledgement or aren't company-wide", async () => {
    for (const overrides of [{ requires_acknowledgment: false }, { space: "personal", is_company_wide: false }]) {
      const db = seed(overrides);
      const res = await notifyDocumentPublished(createFakeSupabase(db), { orgId: ORG, documentId: DOC });
      expect(res).toEqual({ status: "not_applicable" });
      expect(db.notifications).toHaveLength(0);
      expect(db.documents[0].notified_at).toBeNull();
    }
    expect(batches).toHaveLength(0);
  });

  it("still records the in-app notification when email isn't configured", async () => {
    delete process.env.RESEND_API_KEY;
    const db = seed();
    const res = await notifyDocumentPublished(createFakeSupabase(db), { orgId: ORG, documentId: DOC });
    expect(res).toEqual({ status: "notified", notified: 4, emailed: 0 });
    expect(db.notifications).toHaveLength(4);
    expect(batches).toHaveLength(0);
  });

  it("doesn't count emails Resend rejected", async () => {
    batchError = { message: "rate limited" };
    const db = seed();
    const res = await notifyDocumentPublished(createFakeSupabase(db), { orgId: ORG, documentId: DOC });
    expect(res).toEqual({ status: "notified", notified: 4, emailed: 0 });
  });

  it("skips people who already acknowledged an older document", async () => {
    const db = seed();
    db.document_acknowledgments = [
      { org_id: ORG, document_id: DOC, employee_id: "e-1" },
      { org_id: OTHER_ORG, document_id: DOC, employee_id: "e-admin" }, // other tenant's row must not count
    ];
    const res = await notifyDocumentPublished(createFakeSupabase(db), { orgId: ORG, documentId: DOC });
    expect(res).toEqual({ status: "notified", notified: 3, emailed: 2 });
    expect(db.notifications.map((r) => r.employee_id)).not.toContain("e-1");
    expect(db.notifications.map((r) => r.employee_id)).toContain("e-admin");
  });

  it("uses one-click wording for audit-trail acknowledgement", async () => {
    const db = seed({ ack_method: "audit_trail" });
    await notifyDocumentPublished(createFakeSupabase(db), { orgId: ORG, documentId: DOC });
    expect(batches.flat()[0].react.props.ackMethod).toBe("audit_trail");
  });
});
