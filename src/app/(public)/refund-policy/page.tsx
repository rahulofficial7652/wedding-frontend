import { RotateCcw } from "lucide-react";
import type { Metadata } from "next";
import { Card, CardContent } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Refund & Cancellation Policy",
  description:
    "Refund and cancellation rules for Photexa (photexa.in) digital plans and credit packs.",
};

const SECTIONS = [
  {
    title: "1. Digital Service Only",
    body: "Photexa (photexa.in) offers online software tools and digital credit packs. Since nothing physical is sold or shipped, there is no return or delivery process.",
  },
  {
    title: "2. Cancellations",
    body: "If you are on a recurring plan, you can cancel anytime before your next billing date. You will still have access to your paid features until the current billing period ends.",
  },
  {
    title: "3. When Refunds Apply",
    body: "Credits and digital plans are added to your account right after payment, so we do not offer refunds once you start using them. That said, we will refund your money in these situations:",
    bullets: [
      "You were charged twice for the same purchase by mistake.",
      "Money was deducted from your bank, UPI, or card, but the credits or plan did not show up in your account within 24 hours.",
      "You bought a plan or credit pack by mistake, have not used any credits from it, and contact us within 48 hours of paying.",
    ],
  },
  {
    title: "4. How to Ask for a Refund",
    body: "Email support@photexa.in within 7 days of the payment with:",
    bullets: [
      "Your registered email on photexa.in",
      "Payment reference number or transaction ID",
      "Date, amount paid, and a short note on what happened",
    ],
  },
  {
    title: "5. Refund Timeline",
    body: "Once we verify and approve the request, we process the refund within 2 to 3 working days. Depending on your bank or UPI app, the money usually reaches your original payment account in 5 to 7 working days.",
  },
];

export default function RefundPolicyPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
      <div className="space-y-3 text-center">
        {/* <p className="inline-flex items-center gap-1.5 rounded-full border border-rose-300/70 bg-rose-50/80 px-3 py-1 text-xs font-semibold text-rose-700 dark:border-rose-800/60 dark:bg-rose-950/40 dark:text-rose-300">
          <RotateCcw className="h-3.5 w-3.5" />
          Legal
        </p> */}
        <h1 className="font-sans text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          Refund &amp; Cancellation Policy
        </h1>
        <p className="text-xs font-medium text-muted-foreground">
          Last updated: January 1, 2027
        </p>
      </div>

      <Card className="border-border/80 bg-card/95 shadow-sm">
        <CardContent className="divide-y divide-border/70 p-6 sm:p-8">
          {SECTIONS.map((section) => (
            <section key={section.title} className="space-y-2.5 py-5 first:pt-0 last:pb-0">
              <h2 className="font-sans text-lg font-bold text-foreground">
                {section.title}
              </h2>
              {section.body ? (
                <p className="text-sm leading-relaxed text-stone-600 dark:text-stone-300">
                  {section.body}
                </p>
              ) : null}
              {section.bullets ? (
                <ul className="space-y-2 text-sm leading-relaxed text-stone-600 dark:text-stone-300">
                  {section.bullets.map((item) => (
                    <li key={item} className="flex gap-2">
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-rose-400" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              ) : null}
            </section>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
