import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

// vi.mock factories are hoisted above imports, so the mocks must be too.
const { sendMock, batchMock } = vi.hoisted(() => ({
  sendMock: vi.fn(async (_payload: any, _options?: any) => ({ data: { id: "sent" }, error: null })),
  batchMock: vi.fn(async (_payload: any[], _options?: any) => ({ data: { data: [] }, error: null })),
}));

vi.mock("resend", () => ({
  Resend: class {
    emails = { send: sendMock };
    batch = { send: batchMock };
  },
}));

import {
  emailDomain,
  isPlaceholderEmail,
  withoutPlaceholderRecipients,
} from "../../src/lib/email/placeholder-recipients";
import { resend } from "../../src/lib/resend";

describe("isPlaceholderEmail", () => {
  afterEach(() => {
    delete process.env.EMAIL_BLOCKED_DOMAINS;
  });

  it("flags the seeded demo staff domains", () => {
    expect(isPlaceholderEmail("mohit.singhal@themanproject.com")).toBe(true);
    expect(isPlaceholderEmail("kabir.sen.demo@playpause.studio")).toBe(true);
    expect(isPlaceholderEmail("accounts.demo@frameforge.studio")).toBe(true);
    expect(isPlaceholderEmail("Riya Singh <RIYA.SINGH@TheManProject.com>")).toBe(true);
  });

  it("flags reserved example and test domains", () => {
    expect(isPlaceholderEmail("a@example.com")).toBe(true);
    expect(isPlaceholderEmail("a@corp.test")).toBe(true);
    expect(isPlaceholderEmail("a@demo.invalid")).toBe(true);
  });

  it("leaves real customer and personal addresses alone", () => {
    expect(isPlaceholderEmail("vinay@medialoop.in")).toBe(false);
    expect(isPlaceholderEmail("someone@unicongroup.co.in")).toBe(false);
    expect(isPlaceholderEmail("jambademo@gmail.com")).toBe(false);
    expect(isPlaceholderEmail("amol@jambahr.com")).toBe(false);
    // a look-alike domain is not the demo domain
    expect(isPlaceholderEmail("x@notthemanproject.com")).toBe(false);
  });

  it("ignores empty or malformed input", () => {
    expect(isPlaceholderEmail(null)).toBe(false);
    expect(isPlaceholderEmail("")).toBe(false);
    expect(isPlaceholderEmail("not-an-email")).toBe(false);
  });

  it("adds domains from EMAIL_BLOCKED_DOMAINS", () => {
    process.env.EMAIL_BLOCKED_DOMAINS = " Sample.co , @fake.org";
    expect(isPlaceholderEmail("a@sample.co")).toBe(true);
    expect(isPlaceholderEmail("a@fake.org")).toBe(true);
    expect(isPlaceholderEmail("a@medialoop.in")).toBe(false);
  });

  it("reads the domain out of a display-name address", () => {
    expect(emailDomain("JambaHR <noreply@jambahr.com>")).toBe("jambahr.com");
  });
});

describe("withoutPlaceholderRecipients", () => {
  it("returns the same message when nothing is dropped", () => {
    const msg = { to: "vinay@medialoop.in", subject: "hi" };
    const res = withoutPlaceholderRecipients(msg);
    expect(res.message).toBe(msg);
    expect(res.dropped).toEqual([]);
  });

  it("returns null when every `to` address is a placeholder", () => {
    const res = withoutPlaceholderRecipients({ to: "riya.singh@themanproject.com", subject: "x" });
    expect(res.message).toBeNull();
    expect(res.dropped).toEqual(["riya.singh@themanproject.com"]);
  });

  it("keeps the real recipients and strips placeholders from to, cc and bcc", () => {
    const res = withoutPlaceholderRecipients({
      to: ["vinay@medialoop.in", "neha.sharma@themanproject.com"],
      cc: "kabir.sen.demo@playpause.studio",
      bcc: ["sakshi@medialoop.in", "a@example.com"],
      subject: "x",
    });
    expect(res.message).toEqual({
      to: ["vinay@medialoop.in"],
      bcc: ["sakshi@medialoop.in"],
      subject: "x",
    });
    expect(res.dropped).toHaveLength(3);
  });
});

describe("resend client guard", () => {
  beforeEach(() => {
    sendMock.mockClear();
    batchMock.mockClear();
    vi.spyOn(console, "warn").mockImplementation(() => {});
  });

  it("sends to real addresses unchanged", async () => {
    const msg = { from: "support@jambahr.com", to: "vinay@medialoop.in", subject: "s", html: "<p/>" };
    const res = await resend.emails.send(msg as any);
    expect(sendMock).toHaveBeenCalledTimes(1);
    expect(sendMock.mock.calls[0][0]).toEqual(msg);
    expect(res.error).toBeNull();
  });

  it("skips a send whose only recipient is a demo address, without an error", async () => {
    const res = await resend.emails.send({
      from: "support@jambahr.com",
      to: "mohit.singhal@themanproject.com",
      subject: "JambaHR – 1 document awaiting your acknowledgment",
      html: "<p/>",
    } as any);
    expect(sendMock).not.toHaveBeenCalled();
    expect(res).toEqual({ data: null, error: null });
  });

  it("drops demo messages from a batch and sends the rest", async () => {
    await resend.batch.send([
      { from: "f@jambahr.com", to: "dimple@medialoop.in", subject: "s", html: "x" },
      { from: "f@jambahr.com", to: "zoya.sheikh.demo@playpause.studio", subject: "s", html: "x" },
      { from: "f@jambahr.com", to: "sakshi@medialoop.in", subject: "s", html: "x" },
    ] as any);
    expect(batchMock).toHaveBeenCalledTimes(1);
    expect(batchMock.mock.calls[0][0].map((m: any) => m.to)).toEqual([
      "dimple@medialoop.in",
      "sakshi@medialoop.in",
    ]);
  });

  it("makes no API call when a whole batch is demo addresses", async () => {
    const res = await resend.batch.send([
      { from: "f@jambahr.com", to: "a@themanproject.com", subject: "s", html: "x" },
      { from: "f@jambahr.com", to: "b@frameforge.studio", subject: "s", html: "x" },
    ] as any);
    expect(batchMock).not.toHaveBeenCalled();
    expect(res).toEqual({ data: null, error: null });
  });
});
