import { ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import { Card, CardContent } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "Learn what data photexa.in collects and how we keep your studio accounts and wedding galleries private.",
};

const SECTIONS = [
  {
    title: "1. Information We Collect",
    bullets: [
      {
        label: "Account info:",
        text: "Your name, studio name, email, phone number, and basic Google profile details if you log in with Google.",
      },
      {
        label: "Gallery data:",
        text: "Photos, folder names, album titles, and the photo selections your clients submit.",
      },
      {
        label: "Basic technical data:",
        text: "Browser type, device info, and IP address to keep the site working properly and block spam or abuse.",
      },
    ],
  },
  {
    title: "2. How We Use This Data",
    body: "We use your information to run your account, host your client galleries, process credit purchases, and answer support requests. We do not sell your personal details or your uploaded photos to anyone.",
  },
  {
    title: "3. Payments",
    body: "Online payments are handled by secure Indian payment gateways. Photexa never sees or stores your card numbers, CVV, bank passwords, or UPI PIN.",
  },
  {
    title: "4. Gallery Privacy",
    body: "Your uploaded albums stay private. Only you and the people who have your shared link (and passcode, if you set one) can view them.",
  },
  {
    title: "5. Cookies",
    body: "We use standard browser cookies and local storage to keep you signed in and remember basic settings like light or dark mode.",
  },
  {
    title: "6. Deleting Your Data",
    body: "You can delete any album directly from your dashboard whenever you want. If you want to delete your entire account and all stored data, email us at support@photexa.in from your registered email address.",
  },
  {
    title: "7. Changes to This Policy",
    body: "If we update this policy later, we will post the new version on this page and change the date at the top.",
  },
];

export default function PrivacyPolicyPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
      <div className="space-y-3 text-center">
        {/* <p className="inline-flex items-center gap-1.5 rounded-full border border-rose-300/70 bg-rose-50/80 px-3 py-1 text-xs font-semibold text-rose-700 dark:border-rose-800/60 dark:bg-rose-950/40 dark:text-rose-300">
          <ShieldCheck className="h-3.5 w-3.5" />
          Legal
        </p> */}
        <h1 className="font-sans text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          Privacy Policy
        </h1>
        <p className="text-xs font-medium text-muted-foreground">
          Last updated: January 1, 2027
        </p>
        <p className="mx-auto max-w-2xl text-sm text-stone-600 dark:text-stone-300">
          This page explains what data photexa.in collects and how we handle it.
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
                    <li key={item.label} className="flex gap-2">
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-rose-400" />
                      <span>
                        <strong className="font-semibold text-foreground">
                          {item.label}
                        </strong>{" "}
                        {item.text}
                      </span>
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
