import Link from "next/link";
import { shopConfig } from "@/lib/shopConfig";

export const metadata = {
  title: `Privacy Policy | ${shopConfig.legalName}`,
  description: `How ${shopConfig.legalName} collects, uses, and protects customer information.`,
};

export default function PrivacyPage() {
  return (
    <div className="mx-auto w-full max-w-[820px] px-4 md:px-6 py-6 md:py-10 space-y-6 bg-paper text-ink">
      <header className="space-y-2 border-b border-line pb-5">
        <span className="type-eyebrow text-brand">Legal</span>
        <h1 className="text-2xl md:text-3xl font-bold text-ink tracking-tight">
          Privacy Policy
        </h1>
        <p className="text-xs sm:text-sm text-muted">
          Last updated: {shopConfig.privacyLastUpdated}
        </p>
      </header>

      <div className="bg-surface border border-line rounded-card p-5 sm:p-8 shadow-soft space-y-6 text-sm text-body leading-relaxed">
        <section className="space-y-1.5">
          <h2 className="text-base font-bold text-ink">1. Who we are</h2>
          <p>
            {shopConfig.legalName}, {shopConfig.address.full}. Contact phone:{" "}
            <a
              href={shopConfig.phoneHref}
              className="text-brand font-semibold hover:underline font-tabular"
            >
              {shopConfig.phone}
            </a>{" "}
            · Email:{" "}
            <a
              href={`mailto:${shopConfig.email}`}
              className="text-brand font-semibold hover:underline"
            >
              {shopConfig.email}
            </a>{" "}
            · GSTIN: <span className="font-tabular font-medium text-ink">{shopConfig.gstin}</span>.
          </p>
        </section>

        <section className="space-y-1.5">
          <h2 className="text-base font-bold text-ink">2. What we collect</h2>
          <p>
            We may collect your name, mobile number, email address, delivery
            address, order history, Google sign-in name and email (if you choose
            Google sign-in), and a notification token to deliver order updates.
          </p>
        </section>

        <section className="space-y-1.5">
          <h2 className="text-base font-bold text-ink">3. Why we use your data</h2>
          <p>
            We use this information to sign you in, confirm and deliver your
            orders in {shopConfig.address.city}, send order and uniform updates,
            and handle exchanges and refunds.
          </p>
        </section>

        <section className="space-y-1.5">
          <h2 className="text-base font-bold text-ink">4. Who we share it with</h2>
          <p>
            We share only the necessary details with our payment, sign-in,
            notification, SMS, email, hosting, and error-tracking service
            providers. Card details are handled directly by the payment provider
            and are not stored on our website.
          </p>
        </section>

        <section className="space-y-1.5">
          <h2 className="text-base font-bold text-ink">5. How long we keep it</h2>
          <p>
            We retain order and account records for {shopConfig.privacyRetentionPeriod}{" "}
            from your last order or account activity, unless a longer period is
            required by applicable law.
          </p>
        </section>

        <section className="space-y-1.5">
          <h2 className="text-base font-bold text-ink">6. Your choices</h2>
          <p>
            You can view, correct, or request deletion of your personal data,
            withdraw your consent, and turn off notifications at any time by
            contacting our store.
          </p>
        </section>

        <section className="space-y-1.5">
          <h2 className="text-base font-bold text-ink">7. Children</h2>
          <p>
            Customer accounts on this website are intended for parents,
            guardians, and other adults placing orders on behalf of students.
          </p>
        </section>

        <section className="space-y-1.5">
          <h2 className="text-base font-bold text-ink">8. Complaints</h2>
          <p>
            If you have any questions or complaints regarding your data, contact
            our{" "}
            <strong className="text-ink">{shopConfig.privacyGrievanceName}</strong>{" "}
            at{" "}
            <a
              href={`mailto:${shopConfig.privacyGrievanceEmail}`}
              className="text-brand font-semibold hover:underline"
            >
              {shopConfig.privacyGrievanceEmail}
            </a>{" "}
            or visit our{" "}
            <Link href="/contact" className="text-brand font-semibold hover:underline">
              Contact page
            </Link>
            .
          </p>
        </section>

        <p className="pt-4 border-t border-line text-xs text-muted">
          Note: This is a draft plain-language policy and not legal advice. It
          has not yet been reviewed by a lawyer against India&apos;s Digital
          Personal Data Protection Act and Rules.
        </p>
      </div>
    </div>
  );
}
