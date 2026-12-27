import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";

// Every function exported from a "use server" file can be called by any browser
// with any arguments. Each must check who is calling, or be listed here with the
// reason it is public.
const ACTIONS = resolve(__dirname, "../../src/actions");

const GUARD = new RegExp(
  [
    "getCurrentUser\\(", "currentUser\\(", "getOrgContext\\(", "getOrgId\\(", "getHire(Admin)?Context\\(", "getReferrerContext\\(",
    "getJambaGeoContext\\(", "resolveActor\\(", "requireAuth\\(", "require[A-Z]\\w+\\(", "assert\\w+Access\\(", "adminGuard\\(",
    "callerIdentity\\(", "isSuperadminAuthenticated\\(", "\\bauth\\(\\)",
  ].join("|"),
);

const PUBLIC: Record<string, string> = {
  "contractor-agreements.getAgreementByToken": "single-use token",
  "contractor-agreements.signAgreement": "single-use token",
  "contractor-agreements.declineAgreement": "single-use token",
  "documents-templating.getIssuedDocumentForAck": "token from the employee's email",
  "documents-templating.acknowledgeIssuedDocument": "token from the employee's email",
  "documents-templating.declineIssuedDocument": "token from the employee's email",
  "hire.getApplicationByLoiToken": "candidate token",
  "hire.respondToLOI": "candidate token",
  "hire.getOfferByToken": "candidate token",
  "hire.respondToOffer": "candidate token",
  "hire.getPublicJobs": "public careers page",
  "hire.uploadApplicationFile": "public application form",
  "hire.submitApplication": "public application form",
  "referrals.getReferralByToken": "candidate token",
  "referrals.submitApplicationForReferral": "candidate token",
  "dashboard.getDashboardStats": "delegates to getDashboardData",
  "documents-templating.issueAndSend": "delegates to issueDocuments and sendIssuedDocuments",
  "geo-geofences.toggleGeofenceActive": "delegates to updateGeofence",
  "geo-consents.recordConsent": "stub, returns an error",
  "geo-consents.revokeConsent": "stub, returns an error",
  "geo-sessions.startSession": "stub, returns an error",
  "geo-sessions.endSession": "stub, returns an error",
  "geo-sessions.ingestPings": "stub, returns an error",
};

function exportedActions(): Array<{ name: string; body: string }> {
  const out: Array<{ name: string; body: string }> = [];
  for (const file of readdirSync(ACTIONS).filter((f) => f.endsWith(".ts"))) {
    const src = readFileSync(join(ACTIONS, file), "utf8");
    // The directive may follow comments.
    if (!/^(?:\s|\/\/[^\n]*\n|\/\*[\s\S]*?\*\/)*["']use server["']/.test(src)) continue;
    for (const part of src.split(/^(?=(?:export )?(?:async )?function |export const |const )/m)) {
      const m = /^export (?:async )?function (\w+)|^export const (\w+) = async/.exec(part);
      if (m) out.push({ name: `${file.slice(0, -3)}.${m[1] ?? m[2]}`, body: part });
    }
  }
  return out;
}

describe("server actions", () => {
  const actions = exportedActions();

  it("finds the actions", () => expect(actions.length).toBeGreaterThan(200));

  it("all check the caller, or are listed as public", () => {
    const unguarded = actions.filter((a) => !GUARD.test(a.body) && !PUBLIC[a.name]).map((a) => a.name);
    expect(unguarded, "add a guard, move it to a plain module, or list it in PUBLIC with a reason").toEqual([]);
  });

  it("has no stale entries in the public list", () => {
    const names = new Set(actions.map((a) => a.name));
    expect(Object.keys(PUBLIC).filter((n) => !names.has(n))).toEqual([]);
  });

  it("none take the org id from the browser", () => {
    const offenders = actions.filter((a) => /^export async function \w+\(\s*(orgId|org_id)\b/.test(a.body)).map((a) => a.name);
    // switchActiveOrg checks real membership; removeOrgFromGroup is superadmin-only.
    expect(offenders).toEqual(["active-org.switchActiveOrg", "company-groups.removeOrgFromGroup"]);
  });
});
