"use client";

import {
  Book,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Heart,
  MousePointerClick,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

interface ShowcasePhoto {
  id: string;
  fileName: string;
  category: string;
  caption: string;
  src: string;
  pageNumber: number;
}

const SHOWCASE_PHOTOS: ShowcasePhoto[] = [
  {
    id: "prewedding",
    fileName: "DSC_0142.JPG",
    category: "Pre-Wedding",
    caption: "Golden Hour Palace Portrait",
    src: "/images/showcase/prewedding.jpg",
    pageNumber: 1,
  },
  {
    id: "haldi",
    fileName: "DSC_0289.JPG",
    category: "Haldi",
    caption: "Marigold Petals Shower",
    src: "/images/showcase/haldi.jpg",
    pageNumber: 2,
  },
  {
    id: "mehandi",
    fileName: "DSC_0315.JPG",
    category: "Mehandi",
    caption: "Bridal Henna & Florals",
    src: "/images/showcase/mehandi.jpg",
    pageNumber: 3,
  },
  {
    id: "sangeet",
    fileName: "DSC_0478.JPG",
    category: "Sangeet",
    caption: "First Dance Under Lights",
    src: "/images/showcase/sangeet.jpg",
    pageNumber: 4,
  },
  {
    id: "wedding",
    fileName: "DSC_0612.JPG",
    category: "Wedding",
    caption: "Royal Varmala Moment",
    src: "/images/showcase/wedding.jpg",
    pageNumber: 5,
  },
  {
    id: "reception",
    fileName: "DSC_0790.JPG",
    category: "Reception",
    caption: "Grand Sparkler Exit",
    src: "/images/showcase/reception.jpg",
    pageNumber: 6,
  },
];

const TOTAL_SPREADS = SHOWCASE_PHOTOS.length / 2; // 3 spreads = 6 pages

interface RectSnapshot {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface FlyingPhoto {
  key: number;
  photo: ShowcasePhoto;
  from: RectSnapshot;
  to: RectSnapshot;
}

interface ActiveFlip {
  key: number;
  direction: "next" | "prev";
  fromSpread: number;
  toSpread: number;
}

function AlbumPageContent({
  pageNumber,
  photo,
  placed,
  side,
  innerRef,
}: {
  pageNumber: number;
  photo: ShowcasePhoto | undefined;
  placed: boolean;
  side: "left" | "right";
  innerRef?: (el: HTMLDivElement | null) => void;
}) {
  const showImage = Boolean(photo && placed);
  return (
    <div
      className={cn(
        "flex h-full w-full flex-col justify-between bg-[#fffaf5] p-2.5 sm:p-3.5 lg:p-4 dark:bg-zinc-900",
        side === "left" ? "pr-3.5 sm:pr-5 lg:pr-6" : "pl-3.5 sm:pl-5 lg:pl-6"
      )}
    >
      {/* Top tiny album header */}
      <div className="mb-2 flex items-center justify-between text-[10px] font-medium tracking-wider text-stone-400 uppercase sm:mb-3 sm:text-[11px]">
        <span>{photo?.category ?? "Album Page"}</span>
        <span className="font-script text-sm font-normal tracking-normal text-rose-500 lowercase sm:text-base">
          Riya &amp; Aarav
        </span>
      </div>

      {/* Main full-page printed photo frame */}
      <div
        ref={innerRef}
        className={cn(
          "relative aspect-[4/3] w-full flex-1 overflow-hidden rounded-xl border-2 transition-all duration-300",
          showImage
            ? "border-white bg-white shadow-lg ring-1 ring-black/10 dark:border-zinc-800 dark:bg-zinc-800"
            : "border-dashed border-rose-300/80 bg-rose-50/45 dark:border-stone-700 dark:bg-stone-800/50"
        )}
      >
        {showImage && photo ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ type: "spring", stiffness: 250, damping: 24 }}
            className="relative h-full w-full"
          >
            <img
              src={photo.src}
              alt={`${photo.category} wedding moment`}
              className="h-full w-full object-cover"
            />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/65 via-black/20 to-transparent" />
            <div className="absolute inset-x-2.5 bottom-2 flex items-center justify-between gap-2 text-white">
              <span className="truncate text-[11px] font-medium drop-shadow-xs sm:text-xs">
                {photo.caption}
              </span>
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-white shadow-xs">
                <Check className="h-3 w-3" />
              </span>
            </div>
          </motion.div>
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-1.5 p-4 text-center text-rose-400 dark:text-stone-500">
            <BookOpen className="h-6 w-6 opacity-50 sm:h-8 sm:w-8" />
            <p className="text-xs font-semibold sm:text-sm">
              Page {String(pageNumber).padStart(2, "0")}
            </p>
            <p className="text-[11px] opacity-80">
              Select {photo?.category ?? "a photo"} to set here
            </p>
          </div>
        )}
      </div>

      {/* Bottom printed page footer */}
      <div
        className={cn(
          "mt-2 flex items-center justify-between text-[10px] font-medium text-stone-500 sm:mt-3 sm:text-xs dark:text-stone-400",
          side === "right" && "flex-row-reverse"
        )}
      >
        <span className="tabular-nums">
          Page {String(pageNumber).padStart(2, "0")}
        </span>
        <span className="truncate opacity-80">
          {showImage && photo ? photo.fileName : "Empty Frame"}
        </span>
      </div>
    </div>
  );
}

export function AlbumSelectionShowcase() {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [arrivedIds, setArrivedIds] = useState<string[]>([]);
  const [hoveredDemoId, setHoveredDemoId] = useState<string | null>(null);
  const [spreadIndex, setSpreadIndex] = useState(0);
  const [isFolded, setIsFolded] = useState(false);
  const [isPlaying, setIsPlaying] = useState(true);
  const [flyingPhotos, setFlyingPhotos] = useState<FlyingPhoto[]>([]);
  const [activeFlip, setActiveFlip] = useState<ActiveFlip | null>(null);

  const stageRef = useRef<HTMLDivElement>(null);
  const galleryScrollRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const leftSlotRef = useRef<HTMLDivElement | null>(null);
  const rightSlotRef = useRef<HTMLDivElement | null>(null);

  const selectedIdsRef = useRef<string[]>([]);
  const spreadIndexRef = useRef(0);
  const isFoldedRef = useRef(false);
  const flightKeyRef = useRef(0);
  const flipKeyRef = useRef(0);
  const flightTimersRef = useRef<number[]>([]);
  const flipTimerRef = useRef<number | null>(null);
  const demoTimerRef = useRef<number | null>(null);

  const clearFlightTimers = useCallback(() => {
    for (const timer of flightTimersRef.current) {
      window.clearTimeout(timer);
    }
    flightTimersRef.current = [];
  }, []);

  const clearFlipTimer = useCallback(() => {
    if (flipTimerRef.current !== null) {
      window.clearTimeout(flipTimerRef.current);
      flipTimerRef.current = null;
    }
  }, []);

  const clearDemoTimer = useCallback(() => {
    if (demoTimerRef.current !== null) {
      window.clearTimeout(demoTimerRef.current);
      demoTimerRef.current = null;
    }
  }, []);

  const scheduleFlight = useCallback((fn: () => void, delayMs: number) => {
    const id = window.setTimeout(() => {
      flightTimersRef.current = flightTimersRef.current.filter((t) => t !== id);
      fn();
    }, delayMs);
    flightTimersRef.current.push(id);
    return id;
  }, []);

  const scheduleDemo = useCallback(
    (fn: () => void, delayMs: number) => {
      clearDemoTimer();
      demoTimerRef.current = window.setTimeout(() => {
        demoTimerRef.current = null;
        fn();
      }, delayMs);
    },
    [clearDemoTimer]
  );

  const setFoldState = useCallback((folded: boolean) => {
    isFoldedRef.current = folded;
    setIsFolded(folded);
  }, []);

  const triggerPageFlip = useCallback(
    (targetSpread: number) => {
      const safeTarget = Math.max(0, Math.min(TOTAL_SPREADS - 1, targetSpread));
      const current = spreadIndexRef.current;
      if (safeTarget === current) return;

      clearFlipTimer();
      flipKeyRef.current += 1;
      const direction: "next" | "prev" = safeTarget > current ? "next" : "prev";

      setActiveFlip({
        key: flipKeyRef.current,
        direction,
        fromSpread: current,
        toSpread: safeTarget,
      });

      flipTimerRef.current = window.setTimeout(() => {
        flipTimerRef.current = null;
        spreadIndexRef.current = safeTarget;
        setSpreadIndex(safeTarget);
        setActiveFlip(null);
      }, 820);
    },
    [clearFlipTimer]
  );

  const launchFlightToPage = useCallback(
    (photo: ShowcasePhoto) => {
      const stageEl = stageRef.current;
      const fromEl = cardRefs.current[photo.id];
      const isLeftPage = photo.pageNumber % 2 === 1;
      const toEl = isLeftPage ? leftSlotRef.current : rightSlotRef.current;

      if (!stageEl || !fromEl || !toEl || isFoldedRef.current) {
        setArrivedIds((prev) =>
          prev.includes(photo.id) ? prev : [...prev, photo.id]
        );
        return;
      }

      const stageRect = stageEl.getBoundingClientRect();
      const fromRect = fromEl.getBoundingClientRect();
      const toRect = toEl.getBoundingClientRect();

      const from: RectSnapshot = {
        x: fromRect.left - stageRect.left,
        y: fromRect.top - stageRect.top,
        width: fromRect.width,
        height: fromRect.height,
      };
      const to: RectSnapshot = {
        x: toRect.left - stageRect.left,
        y: toRect.top - stageRect.top,
        width: toRect.width,
        height: toRect.height,
      };

      flightKeyRef.current += 1;
      const key = flightKeyRef.current;

      setFlyingPhotos((prev) => [...prev, { key, photo, from, to }]);

      scheduleFlight(() => {
        setFlyingPhotos((prev) => prev.filter((item) => item.key !== key));
        setArrivedIds((prev) =>
          prev.includes(photo.id) ? prev : [...prev, photo.id]
        );
      }, 640);
    },
    [scheduleFlight]
  );

  const selectPhoto = useCallback(
    (photoId: string) => {
      const photo = SHOWCASE_PHOTOS.find((p) => p.id === photoId);
      if (!photo) return;
      if (selectedIdsRef.current.includes(photoId)) return;

      const targetSpread = Math.floor((photo.pageNumber - 1) / 2);

      // Unfold first if closed
      if (isFoldedRef.current) {
        setFoldState(false);
      }

      // Launch flying animation cleanly after any spread alignment
      const place = () => {
        if (selectedIdsRef.current.includes(photoId)) return;
        const next = [...selectedIdsRef.current, photoId];
        selectedIdsRef.current = next;
        setSelectedIds(next);
        window.requestAnimationFrame(() => launchFlightToPage(photo));
      };

      if (spreadIndexRef.current !== targetSpread) {
        triggerPageFlip(targetSpread);
        scheduleFlight(place, 860);
      } else {
        place();
      }
    },
    [launchFlightToPage, scheduleFlight, setFoldState, triggerPageFlip]
  );

  const handleManualToggle = useCallback(
    (photoId: string) => {
      clearDemoTimer();
      setIsPlaying(false);
      setHoveredDemoId(null);

      const photo = SHOWCASE_PHOTOS.find((p) => p.id === photoId);
      if (!photo) return;

      if (selectedIdsRef.current.includes(photoId)) {
        const next = selectedIdsRef.current.filter((id) => id !== photoId);
        selectedIdsRef.current = next;
        setSelectedIds(next);
        setArrivedIds((curr) => curr.filter((id) => id !== photoId));
        return;
      }

      selectPhoto(photoId);
    },
    [clearDemoTimer, selectPhoto]
  );

  const handleReplay = useCallback(() => {
    clearDemoTimer();
    clearFlightTimers();
    clearFlipTimer();
    setActiveFlip(null);
    setFlyingPhotos([]);
    selectedIdsRef.current = [];
    setSelectedIds([]);
    setArrivedIds([]);
    setHoveredDemoId(null);
    spreadIndexRef.current = 0;
    setSpreadIndex(0);
    setFoldState(false);
    setIsPlaying(true);
  }, [clearDemoTimer, clearFlightTimers, clearFlipTimer, setFoldState]);

  const handleManualSpread = useCallback(
    (nextSpread: number) => {
      clearDemoTimer();
      setIsPlaying(false);
      setHoveredDemoId(null);
      if (isFoldedRef.current) setFoldState(false);
      triggerPageFlip(nextSpread);
    },
    [clearDemoTimer, setFoldState, triggerPageFlip]
  );

  const handleToggleFold = useCallback(() => {
    clearDemoTimer();
    setIsPlaying(false);
    setHoveredDemoId(null);
    setActiveFlip(null);
    clearFlipTimer();
    setFoldState(!isFoldedRef.current);
  }, [clearDemoTimer, clearFlipTimer, setFoldState]);

  // Clean up all timers on unmount
  useEffect(() => {
    return () => {
      clearDemoTimer();
      clearFlightTimers();
      clearFlipTimer();
    };
  }, [clearDemoTimer, clearFlightTimers, clearFlipTimer]);

  // Smooth looping auto-demo: select photos → auto-move up in gallery → fly into album → flip pages → fold book → loop!
  useEffect(() => {
    if (!isPlaying) return;

    let cancelled = false;

    const runNextStep = () => {
      if (cancelled) return;

      const currentSelected = selectedIdsRef.current;

      // All 6 photos placed! Fold book closed briefly, then unfold & restart.
      if (currentSelected.length >= SHOWCASE_PHOTOS.length) {
        scheduleDemo(() => {
          if (cancelled) return;
          setFoldState(true);

          scheduleDemo(() => {
            if (cancelled) return;
            clearFlightTimers();
            clearFlipTimer();
            setActiveFlip(null);
            setFlyingPhotos([]);
            selectedIdsRef.current = [];
            setSelectedIds([]);
            setArrivedIds([]);
            setHoveredDemoId(null);
            spreadIndexRef.current = 0;
            setSpreadIndex(0);
            setFoldState(false);
            if (galleryScrollRef.current) {
              galleryScrollRef.current.scrollTo({ top: 0, behavior: "smooth" });
            }
            scheduleDemo(runNextStep, 900);
          }, 2600);
        }, 1600);
        return;
      }

      if (isFoldedRef.current) {
        setFoldState(false);
        scheduleDemo(runNextStep, 750);
        return;
      }

      const nextPhoto = SHOWCASE_PHOTOS.find(
        (p) => !currentSelected.includes(p.id)
      );
      if (!nextPhoto) return;

      const targetSpread = Math.floor((nextPhoto.pageNumber - 1) / 2);

      // Flip album page in 3D before placing the next spread's photos
      if (spreadIndexRef.current !== targetSpread) {
        triggerPageFlip(targetSpread);
        scheduleDemo(runNextStep, 1050);
        return;
      }

      // Highlight card
      setHoveredDemoId(nextPhoto.id);

      // Select & fly into the open album page
      scheduleDemo(() => {
        if (cancelled) return;
        selectPhoto(nextPhoto.id);

        scheduleDemo(() => {
          if (cancelled) return;
          setHoveredDemoId(null);
          scheduleDemo(runNextStep, 1050);
        }, 420);
      }, 550);
    };

    scheduleDemo(runNextStep, 600);
    return () => {
      cancelled = true;
      clearDemoTimer();
    };
  }, [
    clearDemoTimer,
    clearFlightTimers,
    clearFlipTimer,
    isPlaying,
    scheduleDemo,
    selectPhoto,
    setFoldState,
    triggerPageFlip,
  ]);

  const progressPercent = Math.round(
    (selectedIds.length / SHOWCASE_PHOTOS.length) * 100
  );
  const albumComplete = arrivedIds.length === SHOWCASE_PHOTOS.length;
  const displaySpread = activeFlip ? activeFlip.toSpread : spreadIndex;

  // Order photos for the left panel: unselected stay below, selected smoothly auto-move to the top!
  const pendingPhotosList = SHOWCASE_PHOTOS.filter(
    (p) => !selectedIds.includes(p.id)
  );

  // Determine static pages rendered underneath any active 3D flip leaf
  const staticLeftSpread = activeFlip
    ? activeFlip.direction === "next"
      ? activeFlip.fromSpread
      : activeFlip.toSpread
    : spreadIndex;
  const staticRightSpread = activeFlip
    ? activeFlip.direction === "next"
      ? activeFlip.toSpread
      : activeFlip.fromSpread
    : spreadIndex;

  const leftPhoto = SHOWCASE_PHOTOS[staticLeftSpread * 2];
  const rightPhoto = SHOWCASE_PHOTOS[staticRightSpread * 2 + 1];

  // Flip leaf front (visible at 0deg on right) & back (visible at -180deg on left)
  const leafFrontPhoto = activeFlip
    ? activeFlip.direction === "next"
      ? SHOWCASE_PHOTOS[activeFlip.fromSpread * 2 + 1]
      : SHOWCASE_PHOTOS[activeFlip.toSpread * 2 + 1]
    : undefined;
  const leafBackPhoto = activeFlip
    ? activeFlip.direction === "next"
      ? SHOWCASE_PHOTOS[activeFlip.toSpread * 2]
      : SHOWCASE_PHOTOS[activeFlip.fromSpread * 2]
    : undefined;

  return (
    <MotionConfig reducedMotion="user">
      <section
        id="album-demo"
        className="landing-glow-2 w-full py-10 scroll-mt-16 sm:py-14 lg:py-18"
      >
        <div className="w-full space-y-6 px-3 sm:px-6 lg:px-10">
          {/* Section Header */}
          <div className="mx-auto max-w-3xl text-center">
            <p className="inline-flex items-center gap-1.5 rounded-full border border-rose-300/70 bg-rose-50/85 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-rose-700 shadow-2xs dark:border-rose-800/60 dark:bg-rose-950/40 dark:text-rose-300">
              <Sparkles className="h-3.5 w-3.5" />
              Live Selection Preview
            </p>
            <h2 className="mt-3 font-sans text-2xl font-bold tracking-tight text-foreground sm:text-3xl md:text-4xl">
              Watch Selected Photos{" "}
              <span className="bg-gradient-to-r from-rose-500 via-pink-500 to-amber-500 bg-clip-text text-transparent">
                Set &amp; Flip Inside Your Album
              </span>
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-stone-600 sm:text-base dark:text-stone-300">
              Photos move up as clients tap{" "}
              <span className="font-semibold text-rose-600 dark:text-rose-400">
                ❤️ Select
              </span>{" "}
              — filling pages automatically and flipping through your foldable
              printed wedding album.
            </p>
          </div>

          {/* Balanced Studio Showcase Frame (no ultrawide dead space) */}
          <div
            ref={stageRef}
            className="relative mx-auto w-full max-w-[1440px] overflow-hidden rounded-3xl border border-rose-200/80 bg-white/90 p-4 shadow-[0_24px_70px_-20px_rgba(31,20,56,0.18)] backdrop-blur-md sm:p-6 lg:p-7 dark:border-stone-800 dark:bg-zinc-950/85"
          >
            {/* Top Controls Bar */}
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-border/70 pb-4">
              <div className="flex flex-wrap items-center gap-2.5 text-xs sm:text-sm">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-700 dark:bg-rose-950/50 dark:text-rose-300">
                  <Heart className="h-3.5 w-3.5 fill-rose-500 text-rose-500" />
                  Selected: {selectedIds.length} / {SHOWCASE_PHOTOS.length}
                </span>
                <span className="hidden items-center gap-1.5 text-xs text-muted-foreground sm:inline-flex">
                  <MousePointerClick className="h-3.5 w-3.5" />
                  Tap any photo, flip pages, or fold the album
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleToggleFold}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50/70 px-3 py-1.5 text-xs font-semibold text-rose-700 shadow-2xs transition-colors hover:bg-rose-100 dark:border-rose-800/60 dark:bg-rose-950/40 dark:text-rose-300 dark:hover:bg-rose-950/70"
                >
                  {isFolded ? (
                    <>
                      <BookOpen className="h-3.5 w-3.5" />
                      Open Album
                    </>
                  ) : (
                    <>
                      <Book className="h-3.5 w-3.5" />
                      Fold Album
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setIsPlaying((prev) => !prev)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground shadow-2xs transition-colors hover:bg-secondary"
                >
                  {isPlaying ? (
                    <>
                      <Pause className="h-3.5 w-3.5" />
                      Pause
                    </>
                  ) : (
                    <>
                      <Play className="h-3.5 w-3.5" />
                      Auto Play
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleReplay}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground shadow-2xs transition-colors hover:bg-secondary"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Replay
                </button>
              </div>
            </div>

            {/* Main Layout: Proper 4:3 Left Photo Boxes (3x2 grid) + Big Foldable Album (right), LOCKED height */}
            <div className="grid grid-cols-1 items-stretch gap-6 xl:h-[640px] xl:grid-cols-[minmax(390px,480px)_1fr] xl:gap-8">
              {/* LEFT: Proper 4:3 Photo Queue — ALL 6 moved + ALL 6 pending in crisp boxes */}
              <div className="flex flex-col gap-3 xl:h-full xl:min-h-0">
                <div className="shrink-0 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                        Step 1 • Client Gallery
                      </p>
                      <h3 className="font-sans text-base font-bold text-foreground">
                        Select Photos
                      </h3>
                    </div>
                    <span className="text-xs font-semibold tabular-nums text-rose-600 dark:text-rose-400">
                      {progressPercent}%
                    </span>
                  </div>

                  {/* Live progress bar */}
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-rose-100 dark:bg-stone-800">
                    <motion.div
                      className="h-full rounded-full bg-gradient-to-r from-rose-500 via-pink-500 to-amber-500"
                      initial={false}
                      animate={{ width: `${progressPercent}%` }}
                      transition={{ duration: 0.4, ease: "easeOut" }}
                    />
                  </div>
                </div>

                {/* Selected Photos Tray — 6 structured numbered slots so tray NEVER looks empty */}
                <div className="shrink-0 overflow-hidden rounded-2xl border border-emerald-200/80 bg-gradient-to-br from-emerald-50/75 via-white to-teal-50/55 p-3 shadow-2xs xl:h-[286px] dark:border-emerald-900/50 dark:from-emerald-950/30 dark:via-zinc-900/60 dark:to-teal-950/25">
                  <p className="mb-2 flex items-center justify-between text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                    <span className="inline-flex items-center gap-1.5">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Moved to Album ({selectedIds.length}/6)
                    </span>
                    <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                      Auto-sorted ↑
                    </span>
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    {SHOWCASE_PHOTOS.map((slotPhoto) => {
                      const isPicked = selectedIds.includes(slotPhoto.id);
                      return (
                        <div
                          key={slotPhoto.id}
                          className={cn(
                            "relative aspect-[4/3] w-full overflow-hidden rounded-xl border transition-all duration-300",
                            isPicked
                              ? "border-2 border-emerald-400 bg-stone-100 shadow-xs dark:bg-stone-900"
                              : "border-dashed border-emerald-300/75 bg-white/70 dark:border-emerald-800/60 dark:bg-zinc-900/50"
                          )}
                        >
                          {isPicked ? (
                            <motion.button
                              type="button"
                              initial={{ opacity: 0, y: 18, scale: 0.85 }}
                              animate={{ opacity: 1, y: 0, scale: 1 }}
                              transition={{
                                type: "spring",
                                stiffness: 320,
                                damping: 24,
                              }}
                              onClick={() => handleManualToggle(slotPhoto.id)}
                              title={`Click to remove ${slotPhoto.category}`}
                              className="group relative h-full w-full cursor-pointer"
                            >
                              <img
                                src={slotPhoto.src}
                                alt={slotPhoto.category}
                                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                              />
                              <span className="absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500 text-white shadow-xs">
                                <Check className="h-2.5 w-2.5" />
                              </span>
                              <span className="absolute inset-x-0 bottom-0 truncate bg-black/65 px-1.5 py-0.5 text-[9px] font-medium text-white">
                                P{slotPhoto.pageNumber} • {slotPhoto.category}
                              </span>
                            </motion.button>
                          ) : (
                            <div className="flex h-full flex-col items-center justify-center gap-0.5 px-1 text-center text-emerald-700/55 dark:text-emerald-300/45">
                              <span className="text-[10px] font-bold">
                                P{slotPhoto.pageNumber}
                              </span>
                              <span className="truncate text-[9px] font-medium">
                                {slotPhoto.category}
                              </span>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Remaining Unselected Photos — framed symmetrical 3x2 gallery card, zero scrollbars */}
                <div
                  ref={galleryScrollRef}
                  className="min-h-0 flex-1 overflow-hidden rounded-2xl border border-border/75 bg-stone-50/75 p-3 shadow-2xs dark:border-stone-800 dark:bg-zinc-900/55"
                >
                  <p className="mb-2 flex items-center justify-between text-[11px] font-semibold text-muted-foreground">
                    <span>Gallery Queue</span>
                    <span className="tabular-nums">
                      {pendingPhotosList.length} remaining
                    </span>
                  </p>
                  {pendingPhotosList.length === 0 ? (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="flex h-[calc(100%-24px)] flex-col items-center justify-center rounded-xl border border-dashed border-emerald-300/80 bg-emerald-50/70 p-4 text-center text-sm font-medium text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/35 dark:text-emerald-200"
                    >
                      <CheckCircle2 className="mx-auto mb-1.5 h-6 w-6 text-emerald-600 dark:text-emerald-400" />
                      All 6 moments placed in album!
                    </motion.div>
                  ) : (
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                      <AnimatePresence initial={false}>
                        {pendingPhotosList.map((photo) => {
                          const isDemoTarget = hoveredDemoId === photo.id;
                          return (
                            <motion.button
                              key={photo.id}
                              layout
                              initial={{ opacity: 0, y: 18 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: -32, scale: 0.85 }}
                              transition={{
                                type: "spring",
                                stiffness: 280,
                                damping: 26,
                              }}
                              ref={(el) => {
                                cardRefs.current[photo.id] = el;
                              }}
                              type="button"
                              onClick={() => handleManualToggle(photo.id)}
                              className={cn(
                                "group relative cursor-pointer overflow-hidden rounded-2xl border-2 bg-stone-100 text-left transition-colors duration-200 dark:bg-stone-900",
                                isDemoTarget
                                  ? "border-purple-500 shadow-lg ring-4 ring-purple-300/60 dark:ring-purple-500/35"
                                  : "border-border/60 hover:border-rose-400 hover:shadow-md"
                              )}
                            >
                              <div className="relative aspect-[4/3] w-full overflow-hidden">
                                <img
                                  src={photo.src}
                                  alt={`${photo.category} wedding photo`}
                                  className={cn(
                                    "h-full w-full object-cover transition-transform duration-500",
                                    isDemoTarget
                                      ? "scale-110"
                                      : "group-hover:scale-105"
                                  )}
                                />
                                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
                                <span className="absolute left-2 top-2 rounded-full bg-black/55 px-2 py-0.5 text-[10px] font-medium text-white backdrop-blur-xs">
                                  {photo.category}
                                </span>
                                <span className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full border border-white/50 bg-black/40 text-white backdrop-blur-xs transition-colors group-hover:border-rose-400 group-hover:bg-rose-500">
                                  <Heart className="h-3.5 w-3.5" />
                                </span>

                                <AnimatePresence>
                                  {isDemoTarget ? (
                                    <motion.span
                                      initial={{ opacity: 0, scale: 0.7 }}
                                      animate={{ opacity: 1, scale: 1 }}
                                      exit={{ opacity: 0, scale: 0.75 }}
                                      className="pointer-events-none absolute inset-0 flex items-center justify-center bg-purple-600/20"
                                    >
                                      <span className="inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-rose-600 shadow-lg">
                                        <Heart className="h-3 w-3 fill-rose-500 text-rose-500" />
                                        Selecting...
                                      </span>
                                    </motion.span>
                                  ) : null}
                                </AnimatePresence>

                                <span className="absolute bottom-1.5 left-2 truncate text-[10px] font-medium text-white/95">
                                  {photo.fileName}
                                </span>
                              </div>
                            </motion.button>
                          );
                        })}
                      </AnimatePresence>
                    </div>
                  )}
                </div>
              </div>

              {/* RIGHT: Bigger Foldable 3D Album (takes remaining full width, fixed height!) */}
              <div className="flex flex-col gap-3 xl:h-full xl:min-h-0">
                <div className="flex shrink-0 flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Step 2 • Foldable Printed Wedding Album
                    </p>
                    <h3 className="inline-flex items-center gap-1.5 font-sans text-base font-bold text-foreground sm:text-lg">
                      <BookOpen className="h-4 w-4 text-rose-500" />
                      Riya &amp; Aarav — Interactive 6-Page Album
                    </h3>
                  </div>

                  <div className="flex items-center gap-2">
                    <AnimatePresence mode="wait">
                      {albumComplete ? (
                        <motion.span
                          key="ready"
                          initial={{ opacity: 0, scale: 0.85 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.85 }}
                          className="inline-flex items-center gap-1 rounded-full border border-emerald-300 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:border-emerald-700/60 dark:bg-emerald-950/50 dark:text-emerald-300"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Album Complete!
                        </motion.span>
                      ) : (
                        <span className="text-xs font-medium text-muted-foreground tabular-nums">
                          Spread {displaySpread + 1} of {TOTAL_SPREADS}
                        </span>
                      )}
                    </AnimatePresence>

                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        aria-label="Previous spread"
                        disabled={displaySpread === 0 && !isFolded}
                        onClick={() => handleManualSpread(displaySpread - 1)}
                        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-border bg-background text-foreground transition-colors hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        aria-label="Next spread"
                        disabled={displaySpread >= TOTAL_SPREADS - 1 && !isFolded}
                        onClick={() => handleManualSpread(displaySpread + 1)}
                        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-border bg-background text-foreground transition-colors hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Warm Studio Tabletop Stage — open & folded occupy exact same locked height! */}
                <div
                  className="relative flex min-h-[290px] w-full flex-1 items-center justify-center overflow-hidden rounded-2xl border border-rose-200/60 bg-gradient-to-br from-rose-50/75 via-stone-50/90 to-amber-50/60 p-4 shadow-inner sm:min-h-[360px] sm:p-6 xl:min-h-0 dark:border-stone-800 dark:from-zinc-900/90 dark:via-stone-900/80 dark:to-zinc-950/90"
                  style={{ perspective: "2000px" }}
                >
                  <AnimatePresence mode="wait">
                    {isFolded ? (
                      /* FOLDED CLOSED HARDCOVER ALBUM */
                      <motion.button
                        key="folded-cover"
                        type="button"
                        onClick={handleToggleFold}
                        title="Click to unfold & open album"
                        initial={{ opacity: 0, rotateY: -65, scale: 0.92 }}
                        animate={{ opacity: 1, rotateY: 0, scale: 1 }}
                        exit={{ opacity: 0, rotateY: -75, scale: 0.94 }}
                        transition={{
                          duration: 0.65,
                          ease: [0.22, 1, 0.36, 1],
                        }}
                        style={{
                          transformStyle: "preserve-3d",
                          transformOrigin: "left center",
                        }}
                        className="group relative mx-auto flex aspect-[4/3] w-full max-w-[430px] cursor-pointer flex-col items-center justify-center overflow-hidden rounded-r-2xl rounded-l-md border-2 border-amber-300/40 bg-gradient-to-br from-[#2a1530] via-[#1c0f28] to-[#341838] p-6 text-center shadow-[16px_20px_50px_rgba(19,11,46,0.45)] transition-transform hover:scale-[1.015] sm:p-10"
                      >
                        {/* Hardcover spine crease */}
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-y-0 left-0 w-7 bg-gradient-to-r from-black/55 via-black/20 to-transparent"
                        />
                        {/* Gold foil inner frame */}
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-5 rounded-xl border border-amber-200/35"
                        />
                        {/* Paper stack edge shimmer on right */}
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-y-2 right-0 w-2 bg-gradient-to-l from-[#f6ead9] to-transparent opacity-80"
                        />

                        <p className="text-[11px] font-semibold tracking-[0.28em] text-amber-200/80 uppercase">
                          Hardcover Wedding Album
                        </p>
                        <p className="mt-4 font-script text-5xl text-white drop-shadow-sm sm:text-6xl">
                          Riya &amp; Aarav
                        </p>
                        <div className="my-4 h-px w-24 bg-gradient-to-r from-transparent via-amber-300/70 to-transparent" />
                        <p className="text-xs font-medium text-rose-100/80">
                          {arrivedIds.length} / {SHOWCASE_PHOTOS.length} Curated
                          Moments • 2026 Edition
                        </p>
                        <span className="mt-6 inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-4 py-1.5 text-xs font-semibold text-white backdrop-blur-xs transition-colors group-hover:bg-white/20">
                          <BookOpen className="h-3.5 w-3.5" />
                          Click to Unfold Album
                        </span>
                      </motion.button>
                    ) : (
                      /* OPEN HUGE 2-PAGE SPREAD WITH REAL 3D PAGE FLIP */
                      <motion.div
                        key="open-spread"
                        initial={{ opacity: 0, rotateX: 8, scale: 0.96 }}
                        animate={{ opacity: 1, rotateX: 0, scale: 1 }}
                        exit={{ opacity: 0, rotateY: 50, scale: 0.92 }}
                        transition={{
                          duration: 0.55,
                          ease: [0.22, 1, 0.36, 1],
                        }}
                        className={cn(
                          "relative mx-auto w-full max-w-[820px] rounded-2xl border-2 bg-gradient-to-br from-stone-300 via-stone-200 to-stone-300 p-2 shadow-[0_24px_65px_-12px_rgba(24,14,42,0.28)] transition-colors duration-500 sm:p-3 dark:from-stone-800 dark:via-stone-900 dark:to-stone-800",
                          albumComplete
                            ? "border-emerald-400/90 dark:border-emerald-600/80"
                            : "border-stone-300/90 dark:border-stone-700"
                        )}
                      >
                        {/* Tactile stacked paper bevel edges on left & right sides */}
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-y-3 -left-1 w-1.5 rounded-l-md bg-gradient-to-r from-stone-300 via-stone-100 to-stone-200 opacity-90 shadow-xs dark:from-stone-700 dark:via-stone-800 dark:to-stone-700"
                        />
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-y-3 -right-1 w-1.5 rounded-r-md bg-gradient-to-l from-stone-300 via-stone-100 to-stone-200 opacity-90 shadow-xs dark:from-stone-700 dark:via-stone-800 dark:to-stone-700"
                        />
                        <div
                          className="relative grid w-full grid-cols-2 overflow-visible rounded-xl bg-[#fffaf5] shadow-inner dark:bg-zinc-900"
                          style={{
                            transformStyle: "preserve-3d",
                            perspective: "2200px",
                          }}
                        >
                          {/* Center Binding Spine Shadow */}
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-y-0 left-1/2 z-30 w-8 -translate-x-1/2 bg-gradient-to-r from-transparent via-black/22 to-transparent opacity-55 sm:w-12 dark:opacity-80"
                          />

                          {/* Static Left Page */}
                          <div className="relative z-10 overflow-hidden rounded-l-xl border-r border-black/5 dark:border-white/5">
                            <AlbumPageContent
                              pageNumber={staticLeftSpread * 2 + 1}
                              photo={leftPhoto}
                              placed={Boolean(
                                leftPhoto && arrivedIds.includes(leftPhoto.id)
                              )}
                              side="left"
                              innerRef={(el) => {
                                leftSlotRef.current = el;
                              }}
                            />
                          </div>

                          {/* Static Right Page */}
                          <div className="relative z-10 overflow-hidden rounded-r-xl">
                            <AlbumPageContent
                              pageNumber={staticRightSpread * 2 + 2}
                              photo={rightPhoto}
                              placed={Boolean(
                                rightPhoto && arrivedIds.includes(rightPhoto.id)
                              )}
                              side="right"
                              innerRef={(el) => {
                                rightSlotRef.current = el;
                              }}
                            />
                          </div>

                          {/* 3D Turning Page Leaf */}
                          {activeFlip ? (
                            <motion.div
                              key={activeFlip.key}
                              initial={{
                                rotateY:
                                  activeFlip.direction === "next" ? 0 : -180,
                              }}
                              animate={{
                                rotateY:
                                  activeFlip.direction === "next" ? -180 : 0,
                              }}
                              transition={{
                                duration: 0.8,
                                ease: [0.35, 0.05, 0.2, 1],
                              }}
                              style={{
                                transformOrigin: "left center",
                                transformStyle: "preserve-3d",
                              }}
                              className="pointer-events-none absolute inset-y-0 left-1/2 z-40 w-1/2"
                            >
                              {/* Front Face (Right-side outgoing / incoming page) */}
                              <div
                                className="absolute inset-0 overflow-hidden rounded-r-xl shadow-2xl"
                                style={{
                                  backfaceVisibility: "hidden",
                                  WebkitBackfaceVisibility: "hidden",
                                }}
                              >
                                <AlbumPageContent
                                  pageNumber={
                                    leafFrontPhoto?.pageNumber ??
                                    staticRightSpread * 2 + 2
                                  }
                                  photo={leafFrontPhoto}
                                  placed={Boolean(
                                    leafFrontPhoto &&
                                      arrivedIds.includes(leafFrontPhoto.id)
                                  )}
                                  side="right"
                                />
                              </div>

                              {/* Back Face (Left-side incoming / outgoing page) */}
                              <div
                                className="absolute inset-0 overflow-hidden rounded-l-xl shadow-2xl"
                                style={{
                                  transform: "rotateY(180deg)",
                                  backfaceVisibility: "hidden",
                                  WebkitBackfaceVisibility: "hidden",
                                }}
                              >
                                <AlbumPageContent
                                  pageNumber={
                                    leafBackPhoto?.pageNumber ??
                                    staticLeftSpread * 2 + 1
                                  }
                                  photo={leafBackPhoto}
                                  placed={Boolean(
                                    leafBackPhoto &&
                                      arrivedIds.includes(leafBackPhoto.id)
                                  )}
                                  side="left"
                                />
                              </div>
                            </motion.div>
                          ) : null}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Clickable Spread Dots */}
                <div className="flex shrink-0 items-center justify-center gap-2 pt-1">
                  {Array.from({ length: TOTAL_SPREADS }).map((_, idx) => {
                    const active = !isFolded && displaySpread === idx;
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleManualSpread(idx)}
                        className={cn(
                          "inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold transition-all",
                          active
                            ? "border-rose-400 bg-rose-500 text-white shadow-xs"
                            : "border-border bg-background/80 text-muted-foreground hover:border-rose-300 hover:text-foreground"
                        )}
                      >
                        P{idx * 2 + 1}–{idx * 2 + 2}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Real-Coordinate Flying Photo Layer (left gallery -> right album page) */}
            <div className="pointer-events-none absolute inset-0 z-50 overflow-hidden">
              <AnimatePresence>
                {flyingPhotos.map((flight) => {
                  const arcTop = Math.min(flight.from.y, flight.to.y) - 42;
                  return (
                    <motion.div
                      key={flight.key}
                      initial={{
                        left: flight.from.x,
                        top: flight.from.y,
                        width: flight.from.width,
                        height: flight.from.height,
                        rotate: 0,
                        scale: 1,
                        opacity: 1,
                      }}
                      animate={{
                        left: [
                          flight.from.x,
                          (flight.from.x + flight.to.x) / 2,
                          flight.to.x,
                        ],
                        top: [flight.from.y, arcTop, flight.to.y],
                        width: [
                          flight.from.width,
                          Math.max(flight.from.width, flight.to.width) * 0.85,
                          flight.to.width,
                        ],
                        height: [
                          flight.from.height,
                          Math.max(flight.from.height, flight.to.height) * 0.85,
                          flight.to.height,
                        ],
                        rotate: [0, -3, 0],
                        scale: [1, 1.04, 1],
                        opacity: [1, 1, 0.96],
                      }}
                      exit={{ opacity: 0 }}
                      transition={{
                        duration: 0.62,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                      className="absolute overflow-hidden rounded-xl border-2 border-white shadow-2xl ring-2 ring-rose-400/75"
                    >
                      <img
                        src={flight.photo.src}
                        alt=""
                        className="h-full w-full object-cover"
                      />
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </section>
    </MotionConfig>
  );
}
