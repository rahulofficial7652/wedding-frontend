"use client";

import {
  BookOpen,
  Camera,
  CheckCircle2,
  CloudUpload,
  FolderPlus,
  Heart,
  Loader2,
  Share2,
  ShieldCheck,
  Sparkles,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useState } from "react";
import { toast } from "sonner";
import { GoogleAuthButton } from "@/components/common/GoogleAuthButton";
import { PasswordInput } from "@/components/common/PasswordInput";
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

const WORKFLOW_STEPS = [
  {
    step: 1,
    title: "Studio Wallet",
    desc: "Photo upload & client browsing is 100% free. 1 Credit = 1 Client-Selected photo — deducted only when Admin clicks Accept.",
    icon: Wallet,
    accent: "text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40",
  },
  {
    step: 2,
    title: "Create Album",
    desc: "Click New Album to set couple title, selection limit, Wedding Date, Romantic Note & Studio WhatsApp/Instagram footer.",
    icon: FolderPlus,
    accent: "text-rose-600 bg-rose-50 dark:bg-rose-950/40",
  },
  {
    step: 3,
    title: "Upload & Folders",
    desc: "Batch upload 100–1000+ photos at once and organize into Pre-Wedding, Haldi, Mehandi, Sangeet, Wedding, Reception (with left/right reorder).",
    icon: CloudUpload,
    accent: "text-amber-600 bg-amber-50 dark:bg-amber-950/40",
  },
  {
    step: 4,
    title: "Book View & Compare",
    desc: "Preview real 2-page wedding album spreads in Book View, or check any 2 similar shots to Compare side-by-side.",
    icon: BookOpen,
    accent: "text-rose-600 bg-rose-50 dark:bg-rose-950/40",
  },
  {
    step: 5,
    title: "Share on WhatsApp",
    desc: "Enable the guest link in Share settings, increase or decrease selection limit anytime, and send directly via Share on WhatsApp.",
    icon: Share2,
    accent: "text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40",
  },
  {
    step: 6,
    title: "Client Selection",
    desc: "Clients view full-screen (1-by-1 finger swipe on mobile), tap ❤️ Select, add retouching notes, view Book View, and tap Final Submit.",
    icon: Heart,
    accent: "text-rose-600 bg-rose-50 dark:bg-rose-950/40",
  },
  {
    step: 7,
    title: "Admin Accept & PC Download",
    desc: "Click Accept on the submitted album (turns green & marks Complete, deducts credits), then Download selected photos into matching non-empty folders on your PC.",
    icon: CheckCircle2,
    accent: "text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40",
  },
];

export default function LandingPage() {
  const router = useRouter();
  const [checkedAuth, setCheckedAuth] = useState(false);
  const [loggedInUser, setLoggedInUser] = useState<AuthUser | null>(null);
  const [activeWorkflowStep, setActiveWorkflowStep] = useState(1);

  const [authTab, setAuthTab] = useState<"signin" | "signup">("signin");
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [signupName, setSignupName] = useState("");
  const [signupEmail, setSignupEmail] = useState("");
  const [signupPassword, setSignupPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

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
        {/* Split-Screen Hero: Full Breathing Room */}
        <section className="landing-hero-bg w-full">
          <div className="mx-auto grid w-full max-w-7xl grid-cols-1 items-center gap-8 px-4 py-10 sm:gap-10 sm:px-6 sm:py-14 lg:min-h-[calc(100vh-4rem)] lg:grid-cols-12 lg:gap-12 lg:px-8">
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
        </section>

        {/* How It Works — Cleanly Separated 7-Step Studio Workflow */}
        <section
          id="how-it-works"
          className="landing-glow-1 w-full py-14 scroll-mt-16 sm:py-20 lg:py-24"
        >
          <div className="mx-auto w-full max-w-7xl space-y-8 px-4 sm:space-y-10 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-rose-600 dark:text-rose-400">
                <Sparkles className="h-3.5 w-3.5" />
                How It Works
              </p>
              <h2 className="mt-2 font-sans text-xl font-bold tracking-tight text-foreground sm:text-2xl md:text-3xl">
                From Upload to Final Album in 7 Simple Steps
              </h2>
              <p className="mt-2 text-sm text-stone-600 dark:text-stone-300">
                Click any step below to follow the complete wedding photography
                studio workflow.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4">
              {WORKFLOW_STEPS.map((item) => {
                const Icon = item.icon;
                const isActive = activeWorkflowStep === item.step;
                return (
                  <button
                    key={item.step}
                    type="button"
                    onClick={() => setActiveWorkflowStep(item.step)}
                    className={cn(
                      "group flex flex-col justify-between rounded-2xl border p-4 text-left transition-all duration-200 hover:-translate-y-1 hover:shadow-md cursor-pointer sm:p-5",
                      isActive
                        ? "border-rose-400 bg-rose-50/85 shadow-sm ring-2 ring-rose-300/60 dark:border-rose-500/70 dark:bg-rose-950/35"
                        : "border-border bg-card hover:border-rose-300 dark:hover:border-rose-500/40",
                      item.step === 7 && "sm:col-span-2 lg:col-span-2",
                    )}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={cn(
                            "flex h-9 w-9 items-center justify-center rounded-xl",
                            item.accent,
                          )}
                        >
                          <Icon className="h-4.5 w-4.5" />
                        </span>
                        <span className="rounded-full bg-secondary px-2.5 py-0.5 text-[11px] font-semibold text-stone-700 dark:text-stone-200">
                          Step {item.step}
                        </span>
                      </div>
                      <h3 className="mt-3.5 font-sans text-base font-bold text-foreground">
                        {item.title}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-stone-600 dark:text-stone-300">
                        {item.desc}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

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
