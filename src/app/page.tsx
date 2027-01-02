"use client";

import {
  BookOpen,
  Camera,
  CheckCircle2,
  ChevronDown,
  Loader2,
  Share2,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { AlbumSelectionShowcase } from "@/components/common/AlbumSelectionShowcase";
import { GoogleAuthButton } from "@/components/common/GoogleAuthButton";
import { PasswordInput } from "@/components/common/PasswordInput";
import { SiteFooter } from "@/components/common/SiteFooter";
import { WorkflowJourney } from "@/components/common/WorkflowJourney";
import { AnimatedThemeToggler } from "@/components/ui/animated-theme-toggler";
import { AuroraText } from "@/components/ui/aurora-text";
import { Badge } from "@/components/ui/badge";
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
import { MagicCard } from "@/components/ui/magic-card";
import {
  clearAuthSession,
  getErrorMessage,
  getStoredToken,
  getStoredUser,
} from "@/lib/api-client";
import { CREDIT_PACKS } from "@/lib/credit-wallet";
import { cn } from "@/lib/utils";
import { authService } from "@/services/auth.service";
import type { AuthUser } from "@/types/auth.types";

export default function LandingPage() {
  const router = useRouter();
  const [checkedAuth, setCheckedAuth] = useState(false);
  const [loggedInUser, setLoggedInUser] = useState<AuthUser | null>(null);

  const [authTab, setAuthTab] = useState<"signin" | "signup">("signin");
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [signupName, setSignupName] = useState("");
  const [signupEmail, setSignupEmail] = useState("");
  const [signupPassword, setSignupPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [hideScrollHint, setHideScrollHint] = useState(false);
  const isPeekingRef = useRef(false);

  useEffect(() => {
    const oauthResult = authService.consumeGoogleOAuthTokenFromLocation();
    if (oauthResult) {
      if (oauthResult.ok) {
        toast.success(`Welcome back, ${oauthResult.user.name}! 💕`);
        router.replace(oauthResult.redirectTo);
        return;
      }
      toast.error(oauthResult.error);
    }

    const token = getStoredToken();
    const user = getStoredUser();
    if (token && user) {
      setLoggedInUser(user);
    } else {
      setLoggedInUser(null);
    }
    setCheckedAuth(true);
  }, [router]);

  // Subtle one-time "peek" scroll nudge after 3.5s so visitors notice content below
  useEffect(() => {
    if (!checkedAuth || typeof window === "undefined") return;
    if (
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    let cancelled = false;
    let rafId: number | null = null;

    const cancelAll = () => {
      cancelled = true;
      isPeekingRef.current = false;
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
      window.clearTimeout(timer);
      detachListeners();
    };

    const onUserInteract = () => {
      cancelAll();
    };

    const detachListeners = () => {
      window.removeEventListener("wheel", onUserInteract);
      window.removeEventListener("touchmove", onUserInteract);
      window.removeEventListener("keydown", onUserInteract);
      window.removeEventListener("pointerdown", onUserInteract);
      window.removeEventListener("focusin", onUserInteract);
    };

    window.addEventListener("wheel", onUserInteract, { passive: true });
    window.addEventListener("touchmove", onUserInteract, { passive: true });
    window.addEventListener("keydown", onUserInteract);
    window.addEventListener("pointerdown", onUserInteract, { passive: true });
    window.addEventListener("focusin", onUserInteract);

    const timer = window.setTimeout(() => {
      if (cancelled || window.scrollY > 30) {
        cancelAll();
        return;
      }

      isPeekingRef.current = true;
      const startY = window.scrollY;
      const peekDistance = Math.min(115, Math.round(window.innerHeight * 0.14));
      const liftDuration = 540;
      const holdDuration = 160;
      const bounceDuration = 1150;
      const startTime = performance.now();

      const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);

      // Natural damped 3-bounce drop curve (soft, tasteful ball physics)
      const easeOutBounce = (t: number) => {
        const n1 = 7.5625;
        const d1 = 2.75;
        if (t < 1 / d1) {
          return n1 * t * t;
        } else if (t < 2 / d1) {
          const u = t - 1.5 / d1;
          return n1 * u * u + 0.75;
        } else if (t < 2.5 / d1) {
          const u = t - 2.25 / d1;
          return n1 * u * u + 0.9375;
        } else {
          const u = t - 2.625 / d1;
          return n1 * u * u + 0.984375;
        }
      };

      const step = (now: number) => {
        if (cancelled) return;
        const elapsed = now - startTime;

        if (elapsed < liftDuration) {
          const p = easeOutCubic(elapsed / liftDuration);
          window.scrollTo({ top: startY + peekDistance * p, behavior: "auto" });
          rafId = window.requestAnimationFrame(step);
        } else if (elapsed < liftDuration + holdDuration) {
          rafId = window.requestAnimationFrame(step);
        } else if (elapsed < liftDuration + holdDuration + bounceDuration) {
          const p = easeOutBounce(
            (elapsed - liftDuration - holdDuration) / bounceDuration
          );
          window.scrollTo({
            top: startY + peekDistance * (1 - p),
            behavior: "auto",
          });
          rafId = window.requestAnimationFrame(step);
        } else {
          window.scrollTo({ top: startY, behavior: "auto" });
          cancelAll();
        }
      };

      rafId = window.requestAnimationFrame(step);
    }, 3500);

    return () => {
      cancelAll();
    };
  }, [checkedAuth]);

  // Hide "Scroll down to see live demo" hint as soon as the user scrolls down
  useEffect(() => {
    if (typeof window === "undefined") return;
    const onScroll = () => {
      if (isPeekingRef.current) return;
      if (window.scrollY > 24) {
        setHideScrollHint(true);
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const dashboardHref =
    loggedInUser?.role === "SUPERADMIN" ? "/admin" : "/albums";

  const handleHomeLogout = async () => {
    setSubmitting(true);
    try {
      await authService.logout();
    } catch {
      clearAuthSession();
    } finally {
      setLoggedInUser(null);
      setSubmitting(false);
      toast.success("Signed out");
    }
  };

  const handleDemoLogin = async (event: FormEvent) => {
    event.preventDefault();
    if (!loginEmail.trim() || !loginPassword) {
      toast.error("Please enter your email and password");
      return;
    }
    setSubmitting(true);
    try {
      const response = await authService.login({
        email: loginEmail.trim(),
        password: loginPassword,
      });
      toast.success(`Welcome back, ${response.name}! 💕`);
      router.replace(response.role === "SUPERADMIN" ? "/admin" : "/albums");
    } catch (error) {
      toast.error(getErrorMessage(error, "Invalid email or password"));
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateAccount = async (event: FormEvent) => {
    event.preventDefault();
    if (!signupName.trim() || !signupEmail.trim() || !signupPassword) {
      toast.error("Please fill in your studio name, email, and password");
      return;
    }
    setSubmitting(true);
    try {
      const result = await authService.signupAndAuthenticate({
        name: signupName.trim(),
        email: signupEmail.trim(),
        password: signupPassword,
      });
      if (result.authenticated) {
        toast.success(`Welcome, ${result.user.name}! 💕`);
        router.replace(result.redirectTo);
        return;
      }
      toast.info(result.message);
      setSignupPassword("");
      setAuthTab("signin");
    } catch (error) {
      toast.error(getErrorMessage(error, "Unable to create account"));
    } finally {
      setSubmitting(false);
    }
  };

  if (!checkedAuth) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-border border-t-foreground" />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-background">
      <header className="sticky top-0 z-40 border-b border-border/70 bg-background/85 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-2 px-3 sm:h-16 sm:px-6 lg:px-8">
          <Link href="/" className="flex shrink-0 items-center gap-2 sm:gap-2.5">
            <img
              src="/logo.png"
              alt="Photexa"
              className="h-10 w-auto rounded-lg object-contain"
            />
            {/* <span className="font-script text-xl font-normal tracking-wide sm:text-2xl">
              Photexa
            </span> */}
          </Link>

          <nav className="hidden items-center gap-1 md:flex" aria-label="Public">
            <Button variant="ghost" size="sm" asChild>
              <Link href="/#how-it-works">How it works</Link>
            </Button>
            <Button variant="ghost" size="sm" asChild>
              <a href="#pricing">Pricing</a>
            </Button>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2">
            {loggedInUser ? (
              <Button size="sm" asChild>
                <Link href={dashboardHref}>
                  {loggedInUser.role === "SUPERADMIN" ? "Admin Panel" : "Dashboard"}
                </Link>
              </Button>
            ) : (
              <>
                <Button variant="outline" size="sm" asChild>
                  <Link href="/login">Sign in</Link>
                </Button>
                <Button size="sm" asChild className="hidden sm:inline-flex">
                  <Link href="/register">Get Started</Link>
                </Button>
              </>
            )}
            <AnimatedThemeToggler className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-foreground transition-colors hover:bg-accent hover:text-accent-foreground [&_svg]:h-4 [&_svg]:w-4" />
          </div>
        </div>
      </header>

      <main className="flex w-full flex-1 flex-col">
        {/* Full-Viewport Split-Screen Hero */}
        <section className="landing-hero-bg relative flex min-h-[calc(100svh-3.5rem)] w-full flex-col justify-between sm:min-h-[calc(100svh-4rem)]">
          <div className="mx-auto grid w-full max-w-[1440px] flex-1 grid-cols-1 items-center gap-8 px-5 py-10 sm:gap-10 sm:px-8 sm:py-12 lg:grid-cols-12 lg:gap-14 lg:px-14">
            {/* Left Hero Copy */}
            <div className="space-y-5 text-center sm:space-y-6 lg:col-span-7 lg:text-left">
              <div className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-rose-300/70 bg-rose-50/80 px-3 py-1 text-[11px] font-semibold text-rose-700 shadow-xs sm:gap-2 sm:px-3.5 sm:text-xs dark:border-rose-800/60 dark:bg-rose-950/40 dark:text-rose-300">
                <Sparkles className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">Wedding Gallery &amp; Client Selection Studio</span>
              </div>

              <h1 className="font-sans text-3xl font-bold leading-[1.15] tracking-tight text-foreground sm:text-5xl lg:text-6xl">
                Deliver timeless{" "}
                <AuroraText className="animate-float-gentle">
                  wedding albums
                </AuroraText>{" "}
                at effortless scale.
              </h1>

              <p className="mx-auto max-w-xl text-sm leading-relaxed text-stone-600 sm:text-base md:text-lg lg:mx-0 dark:text-stone-300">
                Upload unlimited wedding photographs for free, share private
                proofing galleries directly on WhatsApp, and pay only when your
                couples finalize their favorite memories.
              </p>

              <div className="flex flex-wrap items-center justify-center gap-2 pt-1 text-[11px] font-medium text-foreground sm:gap-3 sm:text-xs lg:justify-start">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card/80 px-2.5 py-1.5 shadow-2xs sm:px-3">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                  Unlimited Free Uploads
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card/80 px-2.5 py-1.5 shadow-2xs sm:px-3">
                  <BookOpen className="h-3.5 w-3.5 shrink-0 text-rose-500" />
                  2-Page 3D Book View
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card/80 px-2.5 py-1.5 shadow-2xs sm:px-3">
                  <Share2 className="h-3.5 w-3.5 shrink-0 text-amber-500" />
                  1-Click WhatsApp Share
                </span>
              </div>
            </div>

            {/* Right Side: Interactive Login / Sign Up Card (or Logged-In Dashboard Card) */}
            <div className="mx-auto w-full max-w-md lg:col-span-5 lg:max-w-none">
              {loggedInUser ? (
                <Card className="overflow-hidden border-none bg-transparent p-0 shadow-xl">
                  <MagicCard
                    className="rounded-xl"
                    gradientSize={260}
                    gradientColor="#c084fc"
                    gradientOpacity={0.14}
                    gradientFrom="#9E7AFF"
                    gradientTo="#FE8BBB"
                  >
                    <CardHeader className="pb-3">
                      <Badge variant="success" className="mb-2 w-fit">
                        Signed in
                      </Badge>
                      <CardTitle className="font-sans text-lg font-bold sm:text-xl">
                        Welcome back, {loggedInUser.name}
                      </CardTitle>
                      <CardDescription className="break-all">{loggedInUser.email}</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <Button asChild className="w-full">
                        <Link href={dashboardHref}>
                          {loggedInUser.role === "SUPERADMIN"
                            ? "Open Super Admin Panel"
                            : "Open Studio Albums"}
                        </Link>
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        className="w-full"
                        disabled={submitting}
                        onClick={() => void handleHomeLogout()}
                      >
                        {submitting ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            Signing out...
                          </>
                        ) : (
                          "Sign out"
                        )}
                      </Button>
                    </CardContent>
                  </MagicCard>
                </Card>
              ) : (
                <Card className="overflow-hidden border-none bg-transparent p-0 shadow-xl">
                  <MagicCard
                    className="rounded-xl"
                    gradientSize={260}
                    gradientColor="#c084fc"
                    gradientOpacity={0.14}
                    gradientFrom="#9E7AFF"
                    gradientTo="#FE8BBB"
                  >
                    <CardHeader className="p-4 pb-3 sm:p-6 sm:pb-4">
                      <div className="mb-3 grid grid-cols-2 rounded-xl bg-secondary p-1">
                        <button
                          type="button"
                          onClick={() => setAuthTab("signin")}
                          className={cn(
                            "rounded-lg py-2 text-xs font-semibold transition-all cursor-pointer",
                            authTab === "signin"
                              ? "bg-background text-foreground shadow-xs"
                              : "text-muted-foreground hover:text-foreground",
                          )}
                        >
                          Studio Login
                        </button>
                        <button
                          type="button"
                          onClick={() => setAuthTab("signup")}
                          className={cn(
                            "rounded-lg py-2 text-xs font-semibold transition-all cursor-pointer",
                            authTab === "signup"
                              ? "bg-background text-foreground shadow-xs"
                              : "text-muted-foreground hover:text-foreground",
                          )}
                        >
                          Create Account
                        </button>
                      </div>

                      <CardTitle className="font-sans text-lg font-bold sm:text-xl">
                        {authTab === "signin"
                          ? "Sign in to Studio Admin"
                          : "Create your Studio Account"}
                      </CardTitle>
                      <CardDescription>
                        {authTab === "signin"
                          ? "Demo credentials are pre-filled so you can explore immediately."
                          : "Start with 300 free selected photo credits — no card needed."}
                      </CardDescription>
                    </CardHeader>

                    <CardContent className="space-y-4 p-4 pt-0 sm:p-6 sm:pt-0">
                      {authTab === "signin" ? (
                        <form onSubmit={handleDemoLogin} className="space-y-3.5">
                          <div className="space-y-1.5">
                            <Label htmlFor="home-login-email">Email</Label>
                            <Input
                              id="home-login-email"
                              type="email"
                              value={loginEmail}
                              onChange={(e) => setLoginEmail(e.target.value)}
                              disabled={submitting}
                            />
                          </div>
                          <div className="space-y-1.5">
                            <Label htmlFor="home-login-password">Password</Label>
                            <PasswordInput
                              id="home-login-password"
                              value={loginPassword}
                              onChange={(e) => setLoginPassword(e.target.value)}
                              disabled={submitting}
                            />
                          </div>
                          <Button
                            type="submit"
                            className="w-full"
                            disabled={submitting}
                          >
                            {submitting ? (
                              <>
                                <Loader2 className="h-4 w-4 animate-spin" />
                                Opening Studio...
                              </>
                            ) : (
                              "Sign in to Dashboard"
                            )}
                          </Button>
                          <GoogleAuthButton
                            label="Continue with Google"
                            disabled={submitting}
                          />
                        </form>
                      ) : (
                        <form
                          onSubmit={handleCreateAccount}
                          className="space-y-3.5"
                        >
                          <div className="space-y-1.5">
                            <Label htmlFor="home-signup-name">
                              Studio / Your Name
                            </Label>
                            <Input
                              id="home-signup-name"
                              placeholder="Ex: Royal Lens Studio"
                              value={signupName}
                              onChange={(e) => setSignupName(e.target.value)}
                              disabled={submitting}
                            />
                          </div>
                          <div className="space-y-1.5">
                            <Label htmlFor="home-signup-email">Email</Label>
                            <Input
                              id="home-signup-email"
                              type="email"
                              placeholder="studio@example.com"
                              value={signupEmail}
                              onChange={(e) => setSignupEmail(e.target.value)}
                              disabled={submitting}
                            />
                          </div>
                          <div className="space-y-1.5">
                            <Label htmlFor="home-signup-password">Password</Label>
                            <PasswordInput
                              id="home-signup-password"
                              placeholder="Create a strong password"
                              value={signupPassword}
                              onChange={(e) => setSignupPassword(e.target.value)}
                              disabled={submitting}
                            />
                          </div>
                          <Button
                            type="submit"
                            className="w-full"
                            disabled={submitting}
                          >
                            {submitting ? (
                              <>
                                <Loader2 className="h-4 w-4 animate-spin" />
                                Creating Account...
                              </>
                            ) : (
                              "Create Studio Account"
                            )}
                          </Button>
                          <GoogleAuthButton
                            label="Sign up with Google"
                            disabled={submitting}
                          />
                        </form>
                      )}
                    </CardContent>
                  </MagicCard>
                </Card>
              )}
            </div>
          </div>

          {/* Subtle Scroll-Down Hint Indicator (hides once user scrolls down) */}
          <div
            className={cn(
              "relative flex justify-center pb-5 transition-all duration-300 sm:pb-7",
              hideScrollHint
                ? "pointer-events-none translate-y-2 opacity-0"
                : "opacity-100"
            )}
          >
            <a
              href="#album-demo"
              onClick={() => setHideScrollHint(true)}
              className="group inline-flex items-center gap-2 rounded-full border border-purple-200/80 bg-white/80 px-4 py-1.5 text-xs font-semibold text-stone-700 shadow-sm backdrop-blur-xs transition-all hover:-translate-y-0.5 hover:border-rose-300 hover:text-rose-600 dark:border-white/15 dark:bg-zinc-900/75 dark:text-stone-200"
            >
              <span>Scroll down to see live demo</span>
              <ChevronDown className="h-3.5 w-3.5 animate-bounce text-rose-500" />
            </a>
          </div>
        </section>

        {/* Live Animated Photo Selection → Wedding Album Showcase */}
        <AlbumSelectionShowcase />

        {/* Connected Vertical 7-Step Animated Workflow Journey */}
        <WorkflowJourney />

        {/* Prepaid Credit Packs Pricing Showcase */}
        <section
          id="pricing"
          className="landing-grid-bg w-full py-14 scroll-mt-16 sm:py-20 lg:py-24"
        >
          <div className="mx-auto w-full max-w-7xl space-y-8 px-4 sm:space-y-10 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-rose-600 dark:text-rose-400">
                <Sparkles className="h-3.5 w-3.5" />
                Prepaid Studio Wallet
              </p>
              <h2 className="mt-2 font-sans text-xl font-bold tracking-tight text-foreground sm:text-2xl md:text-3xl">
                Upload Unlimited Free. Pay Only Per Client-Selected Photo.
              </h2>
              <p className="mt-2 text-sm text-stone-600 dark:text-stone-300">
                Normal uploading and browsing are completely free. Credits are
                deducted only after Admin clicks Accept on the client&apos;s final
                submission.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:gap-5 md:grid-cols-3">
              {CREDIT_PACKS.map((pack) => {
                const isPopular = Boolean(pack.badge);
                return (
                  <div
                    key={pack.id}
                    className={cn(
                      "flex flex-col justify-between rounded-2xl border p-5 transition-all sm:p-6",
                      isPopular
                        ? "border-rose-400 bg-rose-50/70 shadow-md ring-1 ring-rose-300/70 dark:border-rose-500/60 dark:bg-rose-950/25"
                        : "border-border bg-card",
                    )}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-sans text-base font-bold text-foreground">
                          {pack.name}
                        </h3>
                        {pack.badge ? (
                          <Badge variant="warning">{pack.badge}</Badge>
                        ) : null}
                      </div>
                      <p className="mt-3 font-sans text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                        ₹{pack.priceInr.toLocaleString("en-IN")}
                      </p>
                      <p className="mt-1 text-sm font-semibold text-rose-600 dark:text-rose-300">
                        {pack.credits.toLocaleString("en-IN")} Selected Photo
                        Credits
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        ({pack.perPhotoRate})
                      </p>
                      <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                        {pack.description}
                      </p>
                    </div>

                    <div className="mt-6 space-y-3">
                      <p className="flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-300">
                        <CheckCircle2 className="h-4 w-4 shrink-0" />
                        Credits never expire • Use anytime
                      </p>
                      <Button
                        asChild
                        variant={isPopular ? "default" : "outline"}
                        className="w-full"
                      >
                        <Link href="/register">Get Started</Link>
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      <footer className="landing-dark-bg w-full">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-10 sm:px-6 lg:px-8">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <p className="font-script text-2xl text-white">Photexa</p>
              <p className="mt-1 text-xs text-purple-100/75">
                Wedding Gallery &amp; Client Selection Studio
              </p>
            </div>
            <nav
              aria-label="Legal and support"
              className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-purple-100/80"
            >
              <Link href="/about-us" className="transition-colors hover:text-white">
                About Us
              </Link>
              <Link href="/contact" className="transition-colors hover:text-white">
                Contact
              </Link>
              <Link href="/privacy-policy" className="transition-colors hover:text-white">
                Privacy Policy
              </Link>
              <Link href="/refund-policy" className="transition-colors hover:text-white">
                Refund Policy
              </Link>
              <Link href="/terms" className="transition-colors hover:text-white">
                Terms &amp; Conditions
              </Link>
            </nav>
          </div>
          <div className="flex flex-col justify-between gap-2 border-t border-white/10 pt-5 text-xs text-purple-100/60 sm:flex-row">
            <p>© {new Date().getFullYear()} Photexa (photexa.in). All rights reserved.</p>
            <p>Support: support@photexa.in</p>
          </div>
        </div>
      </footer>
    </div >
  );
}
