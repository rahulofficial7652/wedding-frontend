"use client";

import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  FolderPlus,
  Heart,
  HelpCircle,
  Share2,
  Sparkles,
  UploadCloud,
  Wallet,
  X,
} from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Button } from "@/components/ui/button";

export interface TourStep {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  targetSelector?: string;
  icon: "wallet" | "album" | "upload" | "book" | "share" | "client" | "accept";
}

const TOUR_STEPS: TourStep[] = [
  {
    id: "wallet",
    title: "1. Prepaid Studio Wallet",
    subtitle: "Upload Unlimited Free",
    description:
      "Uploading photos and client browsing are 100% free. 1 Credit = 1 Client-Selected photo — credits are deducted only after you click Accept on a client's final submission.",
    targetSelector: '[data-tour="wallet-credits"]',
    icon: "wallet",
  },
  {
    id: "create-album",
    title: "2. Create Wedding Album",
    subtitle: "Set Title, Limit & Couple Story",
    description:
      "Click 'New album' to enter the couple's name, set Max Photos Client Can Select (e.g. 200), and optionally add Wedding Date, Romantic Note & Studio WhatsApp/Instagram footer.",
    targetSelector: '[data-tour="new-album"]',
    icon: "album",
  },
  {
    id: "summary-stats",
    title: "3. Track Pending & Complete Albums",
    subtitle: "Instant Status Filter",
    description:
      "Tap Total Album, Pending Album, or Complete Album cards anytime to filter your studio workload. Albums move to Complete only after you click Accept.",
    targetSelector: '[data-tour="album-stats"]',
    icon: "upload",
  },
  {
    id: "upload-folders",
    title: "4. Upload Photos & Custom Folders",
    subtitle: "Pre-Wedding • Haldi • Mehandi • Sangeet",
    description:
      "Open any album to batch-upload 100–1000+ photos at once. Organize them into folders (Pre-Wedding, Haldi, Mehandi, Sangeet, Wedding, Reception) and reorder folders left/right.",
    targetSelector: '[data-tour="album-folders"]',
    icon: "book",
  },
  {
    id: "share-whatsapp",
    title: "5. Share Link & WhatsApp",
    subtitle: "Update Selection Limit Anytime",
    description:
      "Use the Share button to turn on the public guest link, adjust Max Photos Client Can Select even after sharing, and send the link directly via 'Share on WhatsApp'.",
    targetSelector: '[data-tour="album-share"]',
    icon: "share",
  },
  {
    id: "client-experience",
    title: "6. Client Selection, Book View & Compare",
    subtitle: "Desktop 3D & Mobile 1-by-1 Finger Swipe",
    description:
      "Clients view photos full-screen (or swipe 1-by-1 on mobile), preview 2-page spreads in Book View, compare 2 similar shots side-by-side, tap ❤️ Select, and click Final Submit.",
    targetSelector: '[data-tour="album-book-view"]',
    icon: "client",
  },
  {
    id: "accept-download",
    title: "7. Admin Accept & Smart PC Download",
    subtitle: "Auto-Matches Folders & Skips Empty Ones",
    description:
      "Once the client submits, click Accept on the album card or inside the album (turns green & marks Complete). Then click Download to copy selected originals into matching folders on your PC.",
    targetSelector: '[data-tour="album-download"]',
    icon: "accept",
  },
];

const TOUR_STORAGE_KEY = "lumiere_admin_tour_seen";

function findFirstAlbumPath(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem("lumiere_local_albums");
    if (raw) {
      const parsed = JSON.parse(raw) as Array<{ id?: unknown }>;
      if (Array.isArray(parsed) && parsed.length > 0 && typeof parsed[0]?.id === "string" && parsed[0].id) {
        return `/albums/${parsed[0].id}`;
      }
    }
  } catch {
    // Ignore storage parse errors
  }
  const anchor = document.querySelector<HTMLAnchorElement>('a[href^="/albums/"]');
  const href = anchor?.getAttribute("href");
  if (href && href.startsWith("/albums/") && href.length > "/albums/".length) {
    return href;
  }
  return null;
}

function StepIcon({ kind }: { kind: TourStep["icon"] }) {
  switch (kind) {
    case "wallet":
      return <Wallet className="h-5 w-5 text-emerald-600" />;
    case "album":
      return <FolderPlus className="h-5 w-5 text-rose-500" />;
    case "upload":
      return <UploadCloud className="h-5 w-5 text-amber-600" />;
    case "book":
      return <BookOpen className="h-5 w-5 text-rose-500" />;
    case "share":
      return <Share2 className="h-5 w-5 text-emerald-600" />;
    case "client":
      return <Heart className="h-5 w-5 fill-rose-500 text-rose-500" />;
    case "accept":
      return <CheckCircle2 className="h-5 w-5 text-emerald-600" />;
  }
}

interface SpotlightRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

interface AdminGuideTourProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function AdminGuideTour({ open, onOpenChange }: AdminGuideTourProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [stepIndex, setStepIndex] = useState(0);
  const [spotlight, setSpotlight] = useState<SpotlightRect | null>(null);
  const [missingAlbumNotice, setMissingAlbumNotice] = useState(false);

  const currentStep = TOUR_STEPS[stepIndex] ?? TOUR_STEPS[0];

  const updateSpotlight = useCallback(() => {
    if (!open || !currentStep?.targetSelector || typeof document === "undefined") {
      setSpotlight(null);
      return;
    }
    const el = document.querySelector(currentStep.targetSelector);
    if (!el) {
      setSpotlight(null);
      return;
    }
    el.scrollIntoView({ behavior: "smooth", block: "nearest" });
    const rect = el.getBoundingClientRect();
    setSpotlight({
      top: rect.top - 6,
      left: rect.left - 6,
      width: rect.width + 12,
      height: rect.height + 12,
    });
  }, [currentStep?.targetSelector, open]);

  useEffect(() => {
    if (open) {
      setStepIndex(0);
      setMissingAlbumNotice(false);
    }
  }, [open]);

  // Redirect to an album page for Steps 4-7, and back to /albums for Steps 1-3
  useEffect(() => {
    if (!open) return;
    if (stepIndex >= 3) {
      if (!pathname?.startsWith("/albums/")) {
        const albumPath = findFirstAlbumPath();
        if (albumPath) {
          setMissingAlbumNotice(false);
          router.push(albumPath);
        } else {
          setMissingAlbumNotice(true);
        }
      } else {
        setMissingAlbumNotice(false);
      }
    } else if (pathname?.startsWith("/albums/")) {
      setMissingAlbumNotice(false);
      router.push("/albums");
    } else {
      setMissingAlbumNotice(false);
    }
  }, [open, pathname, router, stepIndex]);

  useEffect(() => {
    if (!open) return;
    const raf = window.requestAnimationFrame(updateSpotlight);
    const t1 = window.setTimeout(updateSpotlight, 180);
    const t2 = window.setTimeout(updateSpotlight, 450);
    window.addEventListener("resize", updateSpotlight);
    window.addEventListener("scroll", updateSpotlight, true);
    return () => {
      window.cancelAnimationFrame(raf);
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.removeEventListener("resize", updateSpotlight);
      window.removeEventListener("scroll", updateSpotlight, true);
    };
  }, [open, pathname, stepIndex, updateSpotlight]);

  const handleClose = (redirectToDashboard = false) => {
    setMissingAlbumNotice(false);
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(TOUR_STORAGE_KEY, "1");
      } catch {
        // Ignore storage errors
      }
    }
    onOpenChange(false);
    if (redirectToDashboard && pathname !== "/albums") {
      router.push("/albums");
    }
  };

  if (!open || !currentStep || typeof document === "undefined") return null;

  const isFirst = stepIndex === 0;
  const isLast = stepIndex === TOUR_STEPS.length - 1;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-label="Platform Workflow Guide"
    >
      {/* Dim backdrop (no blur over spotlighted element; cutout dims only outside area) */}
      <div
        className={`fixed inset-0 transition-opacity ${
          spotlight ? "bg-transparent" : "bg-black/50"
        }`}
        onClick={() => handleClose(false)}
      />

      {/* Automatic Highlight Ring around target element when visible on page */}
      {spotlight ? (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed z-50 rounded-2xl border-2 border-rose-400 bg-transparent shadow-[0_0_0_9999px_rgba(0,0,0,0.55)] ring-4 ring-rose-400/40 transition-all duration-300 ease-out"
          style={{
            top: spotlight.top,
            left: spotlight.left,
            width: spotlight.width,
            height: spotlight.height,
          }}
        />
      ) : null}

      {/* Interactive Walkthrough Card (touch & mouse friendly) */}
      <div className="relative z-50 w-full max-w-md overflow-hidden rounded-2xl border border-rose-200/80 bg-card p-5 shadow-2xl sm:p-6 dark:border-stone-800">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 dark:bg-rose-950/50">
              <StepIcon kind={currentStep.icon} />
            </span>
            <div>
              <p className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-rose-600 dark:text-rose-300">
                <Sparkles className="h-3 w-3" />
                Step {stepIndex + 1} of {TOUR_STEPS.length}
              </p>
              <h3 className="font-sans text-base font-bold text-foreground sm:text-lg">
                {currentStep.title}
              </h3>
            </div>
          </div>

          <button
            type="button"
            onClick={() => handleClose(false)}
            aria-label="Close guide"
            className="rounded-lg p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
          {currentStep.subtitle}
        </p>
        <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
          {currentStep.description}
        </p>

        {missingAlbumNotice && stepIndex >= 3 ? (
          <p className="mt-2.5 rounded-lg border border-amber-300/60 bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-200">
            Create an album first to auto-open the inside album screen for Steps 4–7.
          </p>
        ) : null}

        {/* Progress Dots (clickable/tappable directly) */}
        <div className="mt-5 flex items-center justify-center gap-1.5">
          {TOUR_STEPS.map((step, idx) => (
            <button
              key={step.id}
              type="button"
              onClick={() => setStepIndex(idx)}
              aria-label={`Go to step ${idx + 1}`}
              className={`h-2 rounded-full transition-all duration-200 cursor-pointer ${
                idx === stepIndex
                  ? "w-6 bg-rose-500"
                  : "w-2 bg-border hover:bg-muted-foreground/50"
              }`}
            />
          ))}
        </div>

        {/* Navigation Controls */}
        <div className="mt-5 flex items-center justify-between gap-2 border-t border-border pt-4">
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => handleClose(false)}
          >
            Skip
          </Button>

          <div className="flex items-center gap-2">
            {!isFirst ? (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setStepIndex((prev) => Math.max(0, prev - 1))}
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back
              </Button>
            ) : null}

            <Button
              type="button"
              size="sm"
              onClick={() => {
                if (isLast) {
                  handleClose(true);
                } else {
                  setStepIndex((prev) =>
                    Math.min(TOUR_STEPS.length - 1, prev + 1)
                  );
                }
              }}
            >
              {isLast ? (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Finish
                </>
              ) : (
                <>
                  Next
                  <ArrowRight className="h-3.5 w-3.5" />
                </>
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}

export function shouldAutoOpenAdminTour(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(TOUR_STORAGE_KEY) !== "1";
  } catch {
    return false;
  }
}

export function GuideButton({ onClick }: { onClick: () => void }) {
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={onClick}
      title="How to use this platform (Interactive Guide)"
      className="h-8 gap-1.5 rounded-full px-3 text-xs font-medium"
    >
      <HelpCircle className="h-3.5 w-3.5 text-rose-500" />
      <span className="hidden sm:inline">Guide</span>
    </Button>
  );
}
