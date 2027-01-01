import {
    ArrowRight,
    BookOpen,
    CloudUpload,
    Heart,
    Share2,
    Sparkles,
    Wallet,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export const metadata: Metadata = {
    title: "About Us",
    description:
        "Photexa (photexa.in) is an online wedding gallery and client photo selection platform built for photographers and studios.",
};

const FEATURES = [
    {
        icon: CloudUpload,
        title: "Cloud Album Management",
        description:
            "Create and manage event photo albums in the cloud, neatly sorted into ceremony folders.",
    },
    {
        icon: Share2,
        title: "Private Gallery Sharing",
        description:
            "Share private gallery links directly with families and clients — with optional passcode protection.",
    },
    {
        icon: Heart,
        title: "Effortless Client Shortlisting",
        description:
            "Clients open the link on phone or laptop, compare shots, and mark their favorite photos online.",
    },
    {
        icon: BookOpen,
        title: "Digital Book View & Export",
        description:
            "Preview real 2-page album spreads in Book View and export clean selection lists for editing.",
    },
    {
        icon: Wallet,
        title: "Flexible Prepaid Credits",
        description:
            "Buy credit packs based on how much work you have — pay only for what your clients select.",
    },
];

export default function AboutUsPage() {
    return (
        <div className="mx-auto max-w-5xl space-y-12 px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
            <div className="mx-auto max-w-3xl space-y-4 text-center">
                {/* <p className="inline-flex items-center gap-1.5 rounded-full border border-rose-300/70 bg-rose-50/80 px-3 py-1 text-xs font-semibold text-rose-700 dark:border-rose-800/60 dark:bg-rose-950/40 dark:text-rose-300">
                    <Sparkles className="h-3.5 w-3.5" />
                    About Photexa
                </p> */}
                <h1 className="font-sans text-3xl font-bold tracking-tight text-foreground sm:text-5xl">
                    About Us
                </h1>
                <p className="text-sm leading-relaxed text-stone-600 sm:text-base dark:text-stone-300">
                    Photexa (photexa.in) is an online tool built for wedding photographers
                    and photo studios. We help you share event photos with your clients
                    and get their final album selections done without the usual
                    back-and-forth.
                </p>
            </div>

            <Card className="border-border/80 bg-card/90 shadow-sm backdrop-blur-xs">
                <CardContent className="space-y-4 p-6 text-sm leading-relaxed text-stone-600 sm:p-8 sm:text-base dark:text-stone-300">
                    <p>
                        Sending pen drives or managing hundreds of WhatsApp messages wastes
                        time for both studios and families. With Photexa, you upload your
                        event photos to a private gallery, sort them into folders, and share
                        a link with your client. They can open the link on their phone or
                        laptop, compare shots, and mark the photos they want in their final
                        album.
                    </p>
                    <p className="rounded-xl border border-rose-200/70 bg-rose-50/60 p-4 text-sm text-stone-700 dark:border-rose-900/40 dark:bg-rose-950/25 dark:text-stone-200">
                        <strong>Digital Software Service Only:</strong> Photexa is strictly
                        an online software service. We do not sell or ship any physical
                        albums, prints, or products through this website. All payments go
                        toward digital tools and cloud hosting on our platform.
                    </p>
                </CardContent>
            </Card>

            <section className="space-y-6">
                <h2 className="text-center font-sans text-2xl font-bold tracking-tight text-foreground">
                    What you can do on Photexa
                </h2>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {FEATURES.map((item) => {
                        const Icon = item.icon;
                        return (
                            <Card
                                key={item.title}
                                className="border-border/80 bg-card/90 transition-all hover:-translate-y-0.5 hover:border-rose-300 hover:shadow-md dark:hover:border-rose-500/40"
                            >
                                <CardContent className="space-y-3 p-5">
                                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-50 text-rose-600 dark:bg-rose-950/50 dark:text-rose-300">
                                        <Icon className="h-5 w-5" />
                                    </span>
                                    <h3 className="font-sans text-base font-bold text-foreground">
                                        {item.title}
                                    </h3>
                                    <p className="text-sm leading-relaxed text-muted-foreground">
                                        {item.description}
                                    </p>
                                </CardContent>
                            </Card>
                        );
                    })}
                </div>
            </section>

            <Card className="border-rose-200/80 bg-card/95 text-center shadow-sm dark:border-stone-800">
                <CardContent className="space-y-4 p-8">
                    <h2 className="font-sans text-xl font-bold text-foreground sm:text-2xl">
                        Want to see how Photexa works for your studio?
                    </h2>
                    <p className="mx-auto max-w-xl text-sm text-muted-foreground">
                        If you have questions or want to see how it fits your workflow,
                        write to us from the Contact Us page or create your free studio
                        account.
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                        <Button asChild>
                            <Link href="/register">
                                Get Started
                                <ArrowRight className="h-4 w-4" />
                            </Link>
                        </Button>
                        <Button variant="outline" asChild>
                            <Link href="/contact">Contact Us</Link>
                        </Button>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
