"use client";

import { Clock, Mail, MapPin, Phone, Send, Sparkles } from "lucide-react";
import { type FormEvent, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const CONTACT_DETAILS = [
    {
        icon: Mail,
        label: "Email",
        value: "support@photexa.in",
        href: "mailto:support@photexa.in",
    },
    {
        icon: Phone,
        label: "Phone / WhatsApp",
        value: "+91 84002 23324",
        href: "https://wa.me/918400223324",
    },
    {
        icon: MapPin,
        label: "Office Location",
        value: "Robertsganj, Sonbhadra, Uttar Pradesh, India",
    },
    {
        icon: Clock,
        label: "Working Hours",
        value: "Monday to Saturday, 10:00 AM to 7:00 PM IST",
    },
];

export default function ContactPage() {
    const [fullName, setFullName] = useState("");
    const [phone, setPhone] = useState("");
    const [email, setEmail] = useState("");
    const [subject, setSubject] = useState("");
    const [message, setMessage] = useState("");

    const handleSubmit = (event: FormEvent) => {
        event.preventDefault();
        if (!fullName.trim() || !email.trim() || !subject.trim() || !message.trim()) {
            toast.error("Please fill in your name, email, subject, and message.");
            return;
        }

        const mailBody = [
            `Name: ${fullName.trim()}`,
            phone.trim() ? `Phone: ${phone.trim()}` : null,
            `Email: ${email.trim()}`,
            "",
            message.trim(),
        ]
            .filter(Boolean)
            .join("\n");

        const mailtoUrl = `mailto:support@photexa.in?subject=${encodeURIComponent(
            subject.trim()
        )}&body=${encodeURIComponent(mailBody)}`;

        toast.success("Opening your email app to send your message!");
        window.location.href = mailtoUrl;

        setFullName("");
        setPhone("");
        setEmail("");
        setSubject("");
        setMessage("");
    };

    return (
        <div className="mx-auto max-w-6xl space-y-10 px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
            <div className="mx-auto max-w-2xl space-y-3 text-center">
                {/* <p className="inline-flex items-center gap-1.5 rounded-full border border-rose-300/70 bg-rose-50/80 px-3 py-1 text-xs font-semibold text-rose-700 dark:border-rose-800/60 dark:bg-rose-950/40 dark:text-rose-300">
          <Sparkles className="h-3.5 w-3.5" />
          Contact Support
        </p> */}
                <h1 className="font-sans text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                    We&apos;re here to help your studio
                </h1>
                <p className="text-sm text-stone-600 sm:text-base dark:text-stone-300">
                    Need help with your account, a payment issue, or a question about
                    plans? You can reach us using the details below or send a message
                    through the form.
                </p>
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                {/* Contact Details */}
                <div className="space-y-4 lg:col-span-5">
                    {CONTACT_DETAILS.map((item) => {
                        const Icon = item.icon;
                        return (
                            <Card key={item.label} className="border-border/80 bg-card/90">
                                <CardContent className="flex items-start gap-4 p-5">
                                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600 dark:bg-rose-950/50 dark:text-rose-300">
                                        <Icon className="h-5 w-5" />
                                    </span>
                                    <div className="min-w-0 space-y-0.5">
                                        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                            {item.label}
                                        </p>
                                        {item.href ? (
                                            <a
                                                href={item.href}
                                                target={item.href.startsWith("http") ? "_blank" : undefined}
                                                rel={item.href.startsWith("http") ? "noopener noreferrer" : undefined}
                                                className="block break-words text-sm font-medium text-foreground underline-offset-4 hover:underline"
                                            >
                                                {item.value}
                                            </a>
                                        ) : (
                                            <p className="text-sm font-medium text-foreground">
                                                {item.value}
                                            </p>
                                        )}
                                    </div>
                                </CardContent>
                            </Card>
                        );
                    })}

                    <div className="rounded-xl border border-emerald-200/70 bg-emerald-50/70 p-4 text-xs leading-relaxed text-emerald-900 dark:border-emerald-900/40 dark:bg-emerald-950/30 dark:text-emerald-200">
                        We usually reply within one working day. For payment or credit
                        issues, please mention your registered email address and transaction
                        ID so we can check it faster.
                    </div>
                </div>

                {/* Contact Form */}
                <Card className="border-border/80 bg-card/95 shadow-sm lg:col-span-7">
                    <CardHeader>
                        <CardTitle className="font-sans text-xl font-bold">
                            Send us a message
                        </CardTitle>
                        <CardDescription>
                            Fill out the form below and our team will get back to you shortly.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div className="space-y-1.5">
                                    <Label htmlFor="contact-name">Full Name</Label>
                                    <Input
                                        id="contact-name"
                                        placeholder="Your full name"
                                        value={fullName}
                                        onChange={(e) => setFullName(e.target.value)}
                                        required
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="contact-phone">Phone Number</Label>
                                    <Input
                                        id="contact-phone"
                                        type="tel"
                                        placeholder="+91 98765 43210"
                                        value={phone}
                                        onChange={(e) => setPhone(e.target.value)}
                                    />
                                </div>
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="contact-email">Email Address</Label>
                                <Input
                                    id="contact-email"
                                    type="email"
                                    placeholder="studio@example.com"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    required
                                />
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="contact-subject">Subject</Label>
                                <Input
                                    id="contact-subject"
                                    placeholder="Account help, credit pack, or general question"
                                    value={subject}
                                    onChange={(e) => setSubject(e.target.value)}
                                    required
                                />
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="contact-message">Message</Label>
                                <textarea
                                    id="contact-message"
                                    rows={5}
                                    placeholder="Write your message here..."
                                    value={message}
                                    onChange={(e) => setMessage(e.target.value)}
                                    required
                                    className="flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                />
                            </div>

                            <Button type="submit" className="w-full sm:w-auto">
                                <Send className="h-4 w-4" />
                                Send Message
                            </Button>
                        </form>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
