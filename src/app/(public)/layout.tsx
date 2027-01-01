import { Camera } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { AnimatedThemeToggler } from "@/components/ui/animated-theme-toggler";
import { Button } from "@/components/ui/button";
import { SiteFooter } from "@/components/common/SiteFooter";

export default function PublicPagesLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-background">
      <header className="sticky top-0 z-40 border-b border-border/70 bg-background/85 backdrop-blur-md">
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
              <Link href="/#how-it-works">How it works</Link>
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
      <SiteFooter />
    </div>
  );
}
