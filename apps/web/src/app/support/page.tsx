import Link from "next/link";
import Image from "next/image";

export const dynamic = "force-static";

export const metadata = {
  title: "JambaHR Support",
  description:
    "Help with the JambaHR app and web portal: signing in, clocking in, leave, payslips, and how to contact us.",
};

/**
 * Public support page.
 *
 * This is the **Support URL** on both store listings. App Store Connect requires
 * a web page with a way to contact us, so a `mailto:` link alone does not count.
 * Like `/account-deletion` it must be reachable without signing in, so it stays
 * in the middleware public matcher (see `middleware.ts`).
 *
 * Keep the answers true to the product: the app has no public sign-up (an
 * employer must add you first), and sign-in is by one-time code to a work email
 * or phone number. If either changes, change this page too.
 */
export default function SupportPage() {
  return (
    <main className="min-h-screen bg-white dark:bg-[#0a0a0f]">
      <nav className="sticky top-0 z-50 border-b border-border/60 bg-white/80 backdrop-blur-xl dark:bg-[#0a0a0f]/80">
        <div className="mx-auto flex h-16 max-w-3xl items-center justify-between px-6">
          <Link href="/" className="flex items-center gap-2 text-xl font-bold tracking-tight">
            <Image src="/Jamba.png" alt="JambaHR" width={30} height={30} className="rounded-md" />
            <span>
              <span className="text-primary">Jamba</span>HR
            </span>
          </Link>
        </div>
      </nav>

      <article className="mx-auto max-w-3xl px-6 py-16">
        <h1 className="text-4xl font-bold tracking-tight">Support</h1>
        <p className="mt-3 text-muted-foreground">
          Help with the JambaHR mobile app and the web portal. Can&apos;t find your answer? Email{" "}
          <a href="mailto:support@jambahr.com" className="text-primary underline-offset-4 hover:underline">
            support@jambahr.com
          </a>
          .
        </p>

        <div className="prose prose-neutral mt-10 max-w-none dark:prose-invert">
          <h2>Getting started</h2>
          <p>
            JambaHR is used by companies to run HR for their teams. There is no public sign-up:
            your employer adds you first, and then you can sign in to the app or to{" "}
            <a href="https://jambahr.com">jambahr.com</a>.
          </p>
          <ol>
            <li>Install JambaHR from the App Store or Google Play.</li>
            <li>Enter the work email address or mobile number your employer has on file.</li>
            <li>Enter the one-time code we send to that email or phone.</li>
          </ol>

          <h2>Signing in</h2>
          <h3>It says I don&apos;t have an account, or my workspace can&apos;t be found</h3>
          <p>
            Your employer hasn&apos;t added you yet, or has added you under a different email or
            phone number. Ask your HR team to check the details on your employee record. You
            can&apos;t create an account yourself.
          </p>
          <h3>My code hasn&apos;t arrived</h3>
          <ul>
            <li>Check your spam or junk folder for the email.</li>
            <li>Codes expire after a few minutes. Go back and request a new one.</li>
            <li>
              Make sure you entered the same email or number your employer has on file. If you
              sign in by phone, include the right country code.
            </li>
          </ul>
          <h3>I belong to more than one company</h3>
          <p>
            One sign-in can belong to several companies. The app opens the first company you joined.
            To work in another one, use the company switcher at the top left of the web portal.
          </p>

          <h2>Clocking in</h2>
          <ul>
            <li>
              <strong>No signal?</strong> You can still clock in. The punch is saved on your phone
              with the time you tapped, and sent as soon as you&apos;re back online.
            </li>
            <li>
              <strong>Location.</strong> If your company uses location-verified clock-in, the app
              checks your location once, only at the moment you clock in or out, to see whether
              you&apos;re at an office. It never tracks you in the background. If your company
              requires location and you&apos;ve turned it off, turn it back on for JambaHR in your
              phone&apos;s settings.
            </li>
            <li>
              <strong>Wrong time or a missed punch?</strong> Ask your manager or HR team to correct
              it. They can review and fix attendance from the web portal.
            </li>
          </ul>

          <h2>Leave and payslips</h2>
          <ul>
            <li>
              <strong>My leave balance looks wrong.</strong> Balances come from your company&apos;s
              leave policies and the leave already approved. Your HR team can check and adjust it.
            </li>
            <li>
              <strong>I can&apos;t see my payslip.</strong> Payslips appear once your employer has
              run payroll for that month. If one is missing after payday, ask your HR team.
            </li>
          </ul>

          <h2>Notifications</h2>
          <p>
            If you&apos;re not getting notifications for approvals or payslips, check that
            notifications are turned on for JambaHR in your phone&apos;s settings. On Android you
            can control <em>Approvals</em> and <em>Updates</em> separately.
          </p>

          <h2>Your data</h2>
          <ul>
            <li>
              <Link href="/privacy">Privacy Policy</Link>, including how to reach our Grievance
              Officer under the Digital Personal Data Protection Act, 2023.
            </li>
            <li>
              <Link href="/account-deletion">Deleting your account</Link>: how to request it, and
              what your employer keeps.
            </li>
            <li>
              <Link href="/terms">Terms of Service</Link>.
            </li>
          </ul>

          <h2>For employers</h2>
          <p>
            Adding employees, setting up leave policies, attendance, payroll and the other features
            are all done on the web portal at <a href="https://jambahr.com">jambahr.com</a>. For
            help with your account or billing, email{" "}
            <a href="mailto:support@jambahr.com">support@jambahr.com</a> from a registered owner or
            admin address.
          </p>

          <h2>Contact us</h2>
          <p>
            Email <a href="mailto:support@jambahr.com">support@jambahr.com</a>. Tell us the email or
            phone number you sign in with, your company name, and what you were trying to do.
            Screenshots help. Please don&apos;t send passwords or one-time codes.
          </p>
        </div>
      </article>
    </main>
  );
}
