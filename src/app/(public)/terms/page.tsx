import { FileText } from "lucide-react";
import type { Metadata } from "next";
import { Card, CardContent } from "@/components/ui/card";

export const metadata: Metadata = {
    title: "Terms & Conditions",
    description:
        "Terms and conditions for creating an account and using photexa.in.",
};

const SECTIONS = [
    {
        title: "1. What Photexa Provides",
        body: "Photexa is a web-based software service for photographers and studios to host galleries, share links, and collect photo selections from clients. We do not sell or ship any physical goods on photexa.in.",
    },
    {
        title: "2. Your Account",
        body: "You are responsible for keeping your login details safe and for everything done through your account. Please make sure the details you enter during sign-up are accurate.",
    },
    {
        title: "3. Payments and Credits",
        body: "Some features and storage limits require paid plans or credit packs. Prices are shown in Indian Rupees (INR). Credits bought on Photexa can only be used inside your account on photexa.in. They cannot be transferred to another account or exchanged for cash.",
    },
    {
        title: "4. Your Photos and Rights",
        body: "You own all the photos and media you upload. Photexa does not claim ownership over your work. By uploading files, you only give us permission to store and display them so your clients can view and select photos through your shared links. Make sure you have your client's consent before uploading their event photos.",
    },
    {
        title: "5. Fair Use",
        body: "Do not upload illegal, copyrighted (without permission), or explicit material. Do not try to hack, copy, or overload our servers, and do not share one studio account across unrelated businesses to bypass plan limits.",
    },
    {
        title: "6. Backups and Uptime",
        body: "We work hard to keep Photexa running smoothly, but occasional downtime can happen. Please treat Photexa as a client-sharing tool, not your only backup. Always keep original copies of your photos saved on your own drives. If something goes wrong on our side, our maximum liability is limited to the amount you paid us in the last 30 days.",
    },
    {
        title: "7. Account Suspension",
        body: "We may suspend or close accounts that break these rules, misuse the system, or involve fraudulent payments.",
    },
    {
        title: "8. Governing Law",
        body: "These terms follow the laws of India. Any legal dispute will be handled in the courts of Sonbhadra, Uttar Pradesh.",
    },
    {
        title: "9. Contact",
        body: "For any questions about these terms, email support@photexa.in.",
    },
];

export default function TermsPage() {
    return (
        <div className="mx-auto max-w-4xl space-y-8 px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
            <div className="space-y-3 text-center">
                {/* <p className="inline-flex items-center gap-1.5 rounded-full border border-rose-300/70 bg-rose-50/80 px-3 py-1 text-xs font-semibold text-rose-700 dark:border-rose-800/60 dark:bg-rose-950/40 dark:text-rose-300">
          <FileText className="h-3.5 w-3.5" />
          Legal
        </p> */}
                <h1 className="font-sans text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                    Terms &amp; Conditions
                </h1>
                <p className="text-xs font-medium text-muted-foreground">
                    Last updated: January 1, 2027
                </p>
                <p className="mx-auto max-w-2xl text-sm text-stone-600 dark:text-stone-300">
                    By creating an account or using photexa.in, you agree to these terms.
                    If you do not agree with them, please stop using the website.
                </p>
            </div>

            <Card className="border-border/80 bg-card/95 shadow-sm">
                <CardContent className="divide-y divide-border/70 p-6 sm:p-8">
                    {SECTIONS.map((section) => (
                        <section key={section.title} className="space-y-2.5 py-5 first:pt-0 last:pb-0">
                            <h2 className="font-sans text-lg font-bold text-foreground">
                                {section.title}
                            </h2>
                            <p className="text-sm leading-relaxed text-stone-600 dark:text-stone-300">
                                {section.body}
                            </p>
                        </section>
                    ))}
                </CardContent>
            </Card>
        </div>
    );
}
