"use client";

import Link from "next/link";
import { SalaryStructureConfigCard } from "./salary-structure-config-card";
import { RazorpayXCard } from "./razorpayx-card";
import { PayrollEngineSection } from "./payroll/payroll-engine-section";
import type { SalaryStructureConfig } from "@/actions/payroll";
import type { RatioConfig } from "@/lib/ctc";
import type { MaskedRazorpayXCredentials } from "@/actions/razorpayx-credentials";

interface Props {
  activeConfig: RatioConfig;
  history: SalaryStructureConfig[];
  razorpayxCredentials: MaskedRazorpayXCredentials | null;
  showRazorpayX?: boolean;
  /** The "also live in Payroll → Settings" pointer; off when rendered in that tab. */
  showSettingsLink?: boolean;
}

export function PayrollSection({
  activeConfig,
  history,
  razorpayxCredentials,
  showRazorpayX = true,
  showSettingsLink = true,
}: Props) {
  return (
    <div className="space-y-4 p-6">
      <h2 className="text-lg font-semibold">Payroll</h2>
      <p className="text-sm text-muted-foreground">
        Configure the salary-structure ratios applied to new salary upserts. Changes do not
        automatically rewrite existing salaries — use &quot;Recompute all&quot; to propagate.
      </p>
      {showSettingsLink && (
        <p className="text-xs text-muted-foreground">
          Payroll settings also live in{" "}
          <Link href="/dashboard/payroll" className="underline">Payroll → Settings</Link>
          , where Payroll Admins can edit them.
        </p>
      )}
      <SalaryStructureConfigCard activeConfig={activeConfig} history={history} />
      {showRazorpayX && <RazorpayXCard credentials={razorpayxCredentials} />}
      <PayrollEngineSection />
    </div>
  );
}
