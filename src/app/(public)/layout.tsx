import { Camera } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { AnimatedThemeToggler } from "@/components/ui/animated-theme-toggler";
import { Button } from "@/components/ui/button";

const FOOTER_LINKS = [
  { href: "/about-us", label: "About Us" },
  { href: "/contact", label: "Contact" },
  { href: "/privacy-policy", label: "Privacy Policy" },
  { href: "/refund-policy", label: "Refund Policy" },
  { href: "/terms", label: "Terms & Conditions" },
];

export default function PublicPagesLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col overflow-x-hidden bg-background">
      <header className="sticky top-0 z-30 border-b border-border/70 bg-background/85 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-2 px-3 sm:h-16 sm:px-6 lg:px-8">
          <Link href="/" className="flex shrink-0 items-center gap-2 sm:gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Camera className="h-4 w-4" />
            </span>
            <span className="font-script text-xl font-normal tracking-wide sm:text-2xl">
              Photexa
            </span>
          </Link>

          <nav className="hidden items-center gap-1 md:flex" aria-label="Public">
            <Button variant="ghost" size="sm" asChild>
              <Link href="/about-us">About</Link>
            </Button>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/contact">Contact</Link>
            </Button>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/#pricing">Pricing</Link>
            </Button>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <Button variant="outline" size="sm" asChild>
              <Link href="/login">Sign in</Link>
            </Button>
            <Button size="sm" asChild className="hidden sm:inline-flex">
              <Link href="/register">Get Started</Link>
            </Button>
            <AnimatedThemeToggler className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-foreground transition-colors hover:bg-accent hover:text-accent-foreground [&_svg]:h-4 [&_svg]:w-4" />
          </div>
        </div>
      </header>

      <main className="landing-glow-1 flex-1">{children}</main>

      <footer className="landing-dark-bg w-full">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-10 sm:px-6 lg:px-8">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <Link href="/" className="font-script text-2xl text-white">
                Photexa
              </Link>
              <p className="mt-1 text-xs text-purple-100/75">
                Wedding Gallery &amp; Client Selection Studio
              </p>
            </div>

            <nav
              aria-label="Legal and support"
              className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-purple-100/80"
            >
              {FOOTER_LINKS.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="transition-colors hover:text-white"
                >
                  {link.label}
                </Link>
              ))}
            </nav>
          </div>

          <div className="flex flex-col justify-between gap-2 border-t border-white/10 pt-5 text-xs text-purple-100/60 sm:flex-row">
            <p>© {new Date().getFullYear()} Photexa (photexa.in). All rights reserved.</p>
            <p>Support: support@photexa.in</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
