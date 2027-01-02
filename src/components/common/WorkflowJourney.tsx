"use client";

import {
  ArrowDown,
  ArrowLeftRight,
  BookOpen,
  CalendarHeart,
  Camera,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CloudUpload,
  Download,
  Folder,
  FolderPlus,
  Heart,
  Instagram,
  MessageCircle,
  MessageSquare,
  Send,
  Share2,
  Sparkles,
  Users,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useScroll,
  useSpring,
} from "motion/react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/* -------------------------------------------------------------------------- */
/* Interactive looping phase controller (auto-cycles + clickable bars!)       */
/* -------------------------------------------------------------------------- */
function useGuidedPhases(labels: string[], intervalMs = 2800) {
  const [phase, setPhase] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const id = window.setInterval(() => {
      setPhase((prev) => (prev + 1) % labels.length);
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [intervalMs, labels.length, paused]);

  const selectPhase = (idx: number) => {
    setPaused(true);
    setPhase(idx);
  };

  return { phase, selectPhase };
}

function PhaseCaption({
  labels,
  phase,
  onSelect,
  accentBar,
}: {
  labels: string[];
  phase: number;
  onSelect: (idx: number) => void;
  accentBar: string;
}) {
  return (
    <div className="mt-3.5 space-y-2 border-t border-border/60 pt-3">
      <div className="min-h-5 text-[11px] sm:text-xs">
        <AnimatePresence mode="wait">
          <motion.p
            key={phase}
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -5 }}
            transition={{ duration: 0.25 }}
            className="flex items-center gap-2 font-medium text-foreground"
          >
            <span
              className={cn(
                "inline-flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full bg-gradient-to-br text-[10px] font-bold text-white shadow-xs",
                accentBar
              )}
            >
              {phase + 1}
            </span>
            <span>{labels[phase]}</span>
          </motion.p>
        </AnimatePresence>
      </div>
      <div className="flex items-center gap-1.5">
        {labels.map((label, idx) => (
          <button
            key={label}
            type="button"
            onClick={() => onSelect(idx)}
            aria-label={`Preview phase ${idx + 1}: ${label}`}
            className={cn(
              "h-1.5 flex-1 cursor-pointer rounded-full transition-all duration-300",
              idx === phase
                ? cn("bg-gradient-to-r shadow-xs", accentBar)
                : "bg-secondary hover:bg-muted-foreground/40"
            )}
          />
        ))}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Step 1 — Studio Wallet                                                     */
/* -------------------------------------------------------------------------- */
function WalletAnimation() {
  const labels = [
    "Upload 850 photos → Cost is ₹0 (Free)",
    "Client selects 200 photos → Still ₹0 until you Accept",
    "You click Accept → 200 credits deducted (1,200 → 1,000)",
  ];
  const { phase, selectPhase } = useGuidedPhases(labels, 3000);
  const balance = phase === 2 ? 1000 : 1200;

  return (
    <div>
      <div className="space-y-2.5">
        <div className="relative overflow-hidden rounded-xl border border-emerald-300/70 bg-gradient-to-r from-emerald-50 via-teal-50/80 to-emerald-50 px-3.5 py-3 shadow-2xs dark:border-emerald-700/50 dark:from-emerald-950/60 dark:via-teal-950/40 dark:to-emerald-950/60">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-800 dark:text-emerald-200">
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                <Wallet className="h-3.5 w-3.5" />
              </span>
              Wallet Balance
            </span>
            <motion.span
              key={balance}
              initial={{ scale: 0.85, y: -4 }}
              animate={{ scale: 1, y: 0 }}
              transition={{ type: "spring", stiffness: 300, damping: 20 }}
              className="text-base font-bold tabular-nums text-emerald-700 dark:text-emerald-300"
            >
              {balance.toLocaleString("en-IN")} Credits
            </motion.span>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 text-center text-[10px]">
          {[
            { label: "Upload", value: "FREE", active: phase === 0, tone: "emerald" },
            { label: "Browse", value: "FREE", active: phase === 1, tone: "amber" },
            { label: "Accept (200)", value: "-200 Cr", active: phase === 2, tone: "rose" },
          ].map((tile) => (
            <div
              key={tile.label}
              className={cn(
                "rounded-xl border p-2.5 transition-all duration-300",
                tile.active && tile.tone === "emerald"
                  ? "scale-[1.03] border-emerald-400 bg-emerald-50 shadow-sm ring-2 ring-emerald-200 dark:bg-emerald-950/50 dark:ring-emerald-800/50"
                  : tile.active && tile.tone === "amber"
                    ? "scale-[1.03] border-amber-400 bg-amber-50 shadow-sm ring-2 ring-amber-200 dark:bg-amber-950/50 dark:ring-amber-800/50"
                    : tile.active && tile.tone === "rose"
                      ? "scale-[1.03] border-rose-400 bg-rose-50 shadow-sm ring-2 ring-rose-200 dark:bg-rose-950/50 dark:ring-rose-800/50"
                      : "border-border bg-background/80 text-muted-foreground"
              )}
            >
              <p className="text-[11px] font-bold text-foreground">{tile.label}</p>
              <p
                className={cn(
                  "mt-0.5 font-semibold",
                  tile.tone === "rose"
                    ? "text-rose-600 dark:text-rose-400"
                    : "text-emerald-600 dark:text-emerald-400"
                )}
              >
                {tile.value}
              </p>
            </div>
          ))}
        </div>
      </div>

      <PhaseCaption
        labels={labels}
        phase={phase}
        onSelect={selectPhase}
        accentBar="from-emerald-500 to-teal-500"
      />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Step 2 — Create Album                                                      */
/* -------------------------------------------------------------------------- */
function CreateAlbumAnimation() {
  const labels = [
    "Enter couple name & max photos client can select",
    "Add Wedding Date, Romantic Note & studio socials",
    "Click Create — your album is ready to fill!",
  ];
  const { phase, selectPhase } = useGuidedPhases(labels, 2800);

  return (
    <div>
      <div className="space-y-2 rounded-xl border border-border/80 bg-background/95 p-3 shadow-2xs">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-foreground">
            <FolderPlus className="h-3.5 w-3.5 text-rose-500" />
            New Album Form
          </span>
          <span
            className={cn(
              "rounded-full px-2.5 py-0.5 text-[10px] font-bold transition-colors",
              phase === 2
                ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                : "bg-rose-50 text-rose-600 dark:bg-rose-950/50 dark:text-rose-300"
            )}
          >
            {phase === 2 ? "Ready ✓" : `Field ${phase + 1}/2`}
          </span>
        </div>

        <div
          className={cn(
            "grid grid-cols-2 gap-2 rounded-xl border p-2.5 text-[11px] transition-all duration-300",
            phase === 0
              ? "border-rose-400 bg-rose-50/60 shadow-xs ring-2 ring-rose-200/70 dark:bg-rose-950/25 dark:ring-rose-800/40"
              : "border-border bg-card"
          )}
        >
          <div>
            <p className="text-[9px] font-semibold uppercase tracking-wide text-muted-foreground">
              Couple Title
            </p>
            <p className="mt-0.5 font-bold text-foreground">Riya &amp; Aarav</p>
          </div>
          <div>
            <p className="text-[9px] font-semibold uppercase tracking-wide text-muted-foreground">
              Selection Limit
            </p>
            <p className="mt-0.5 font-bold text-rose-600 dark:text-rose-400">
              Max 200 Photos
            </p>
          </div>
        </div>

        <div
          className={cn(
            "space-y-1.5 rounded-xl border p-2.5 text-[11px] transition-all duration-300",
            phase === 1
              ? "border-rose-400 bg-rose-50/60 shadow-xs ring-2 ring-rose-200/70 dark:bg-rose-950/25 dark:ring-rose-800/40"
              : "border-border bg-card"
          )}
        >
          <p className="flex items-center gap-1.5 font-medium text-foreground">
            <CalendarHeart className="h-3.5 w-3.5 text-rose-500" />
            14 Dec 2026 • Forever Starts Here 💕
          </p>
          <div className="flex items-center gap-1.5 text-[10px]">
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 font-medium text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
              <MessageCircle className="h-2.5 w-2.5" /> WhatsApp Link
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-pink-50 px-2 py-0.5 font-medium text-pink-700 dark:bg-pink-950/50 dark:text-pink-300">
              <Instagram className="h-2.5 w-2.5" /> Instagram
            </span>
          </div>
        </div>

        <div className="flex justify-end">
          <motion.span
            animate={phase === 2 ? { scale: [1, 1.07, 1] } : { scale: 1 }}
            className={cn(
              "rounded-lg px-3.5 py-1.5 text-[11px] font-bold shadow-xs transition-colors",
              phase === 2
                ? "bg-gradient-to-r from-emerald-500 to-teal-500 text-white"
                : "bg-primary text-primary-foreground"
            )}
          >
            {phase === 2 ? "Album Created ✓" : "Create Album"}
          </motion.span>
        </div>
      </div>

      <PhaseCaption
        labels={labels}
        phase={phase}
        onSelect={selectPhase}
        accentBar="from-rose-500 to-pink-500"
      />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Step 3 — Upload & Folders                                                  */
/* -------------------------------------------------------------------------- */
const BASE_FOLDERS = [
  "Pre-Wedding",
  "Haldi",
  "Mehandi",
  "Sangeet",
  "Wedding",
  "Reception",
];

function UploadFoldersAnimation() {
  const labels = [
    "Drop 100–1000+ photos at once (batch upload)",
    "Sort photos into ceremony folders automatically",
    "Reorder folders left or right in any sequence",
  ];
  const { phase, selectPhase } = useGuidedPhases(labels, 2800);
  const uploaded = phase === 0 ? 420 : phase === 1 ? 820 : 1000;
  const folders =
    phase === 2
      ? ["Pre-Wedding", "Mehandi", "Haldi", "Sangeet", "Wedding", "Reception"]
      : BASE_FOLDERS;

  return (
    <div>
      <div className="space-y-3 rounded-xl border border-border/80 bg-background/95 p-3 shadow-2xs">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
              <CloudUpload className="h-3.5 w-3.5 text-amber-500" />
              Uploaded Photos
            </span>
            <span className="font-bold tabular-nums text-amber-600 dark:text-amber-400">
              {uploaded} / 1,000
            </span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-amber-100 p-0.5 dark:bg-stone-800">
            <motion.div
              animate={{ width: `${(uploaded / 1000) * 100}%` }}
              transition={{ duration: 0.7, ease: "easeOut" }}
              className="h-full rounded-full bg-gradient-to-r from-amber-400 via-orange-500 to-rose-500"
            />
          </div>
        </div>

        <div className="space-y-2">
          <p className="flex items-center justify-between text-[10px] font-medium text-muted-foreground">
            <span>Ceremony Folders</span>
            <span className="inline-flex items-center gap-1 font-semibold text-amber-600 dark:text-amber-400">
              <ArrowLeftRight className="h-3 w-3" /> ← Reorder →
            </span>
          </p>
          <div className="flex flex-wrap gap-1.5">
            {folders.map((folder, idx) => (
              <motion.span
                key={folder}
                layout
                transition={{ type: "spring", stiffness: 280, damping: 24 }}
                className={cn(
                  "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-semibold transition-shadow",
                  phase === 2 && (idx === 1 || idx === 2)
                    ? "border-amber-400 bg-amber-50 text-amber-800 shadow-sm ring-2 ring-amber-200 dark:bg-amber-950/50 dark:text-amber-200 dark:ring-amber-800/40"
                    : "border-border bg-card text-foreground"
                )}
              >
                <Folder className="h-2.5 w-2.5 opacity-60" />
                {folder}
              </motion.span>
            ))}
          </div>
        </div>
      </div>

      <PhaseCaption
        labels={labels}
        phase={phase}
        onSelect={selectPhase}
        accentBar="from-amber-500 to-orange-500"
      />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Step 4 — Share on WhatsApp (Swapped from Step 5!)                          */
/* -------------------------------------------------------------------------- */
function ShareWhatsAppAnimation() {
  const labels = [
    "Turn Guest Link ON in Share settings",
    "Adjust max selection limit anytime (150 → 200 → 250)",
    "Tap Share on WhatsApp — link + PIN sent in 1 click!",
  ];
  const { phase, selectPhase } = useGuidedPhases(labels, 2800);
  const limit = phase === 0 ? 150 : phase === 1 ? 200 : 250;

  return (
    <div>
      <div className="space-y-2 rounded-xl border border-border/80 bg-background/95 p-3 shadow-2xs">
        <div
          className={cn(
            "flex items-center justify-between rounded-xl border px-3 py-2 text-xs transition-all duration-300",
            phase === 0
              ? "border-emerald-400 bg-emerald-50/70 ring-2 ring-emerald-200/70 dark:bg-emerald-950/35 dark:ring-emerald-800/40"
              : "border-border bg-card"
          )}
        >
          <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
            <Share2 className="h-3.5 w-3.5 text-emerald-500" />
            Public Guest Link
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500 px-2.5 py-0.5 text-[10px] font-bold text-white shadow-2xs">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" />
            ON
          </span>
        </div>

        <div
          className={cn(
            "flex items-center justify-between rounded-xl border px-3 py-2 text-xs transition-all duration-300",
            phase === 1
              ? "border-rose-400 bg-rose-50/70 ring-2 ring-rose-200/70 dark:bg-rose-950/30 dark:ring-rose-800/40"
              : "border-border bg-card"
          )}
        >
          <span className="text-muted-foreground">Max Photos Client Can Select</span>
          <motion.span
            key={limit}
            initial={{ scale: 0.78 }}
            animate={{ scale: 1 }}
            className="rounded-lg bg-secondary px-2.5 py-0.5 font-bold tabular-nums text-foreground"
          >
            {limit}
          </motion.span>
        </div>

        <motion.div
          animate={phase === 2 ? { scale: [1, 1.025, 1] } : { scale: 1 }}
          className={cn(
            "flex items-center gap-2 rounded-xl rounded-bl-xs border px-3 py-2.5 text-[11px] transition-all duration-300",
            phase === 2
              ? "border-emerald-400 bg-gradient-to-r from-emerald-500/20 to-teal-500/15 font-semibold text-emerald-900 shadow-xs ring-2 ring-emerald-200 dark:text-emerald-200 dark:ring-emerald-800/40"
              : "border-border bg-card text-muted-foreground"
          )}
        >
          <MessageCircle className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
          <span className="truncate">
            WhatsApp: &quot;View &amp; select your photos! PIN: 4829 💕&quot;
          </span>
          <Send className="ml-auto h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
        </motion.div>
      </div>

      <PhaseCaption
        labels={labels}
        phase={phase}
        onSelect={selectPhase}
        accentBar="from-emerald-500 to-green-500"
      />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Step 5 — Book View & Compare (Swapped from Step 4!)                        */
/* -------------------------------------------------------------------------- */
function BookAndCompareAnimation() {
  const labels = [
    "Book View: Preview real 2-page printed album spreads",
    "Compare (2): Put 2 similar shots side-by-side to pick the best",
  ];
  const { phase, selectPhase } = useGuidedPhases(labels, 3200);
  const isCompare = phase === 1;

  return (
    <div>
      <div className="space-y-2.5 rounded-xl border border-border/80 bg-background/95 p-3 shadow-2xs">
        <div className="grid grid-cols-2 gap-1.5 rounded-lg bg-secondary p-1 text-[11px] font-semibold">
          <button
            type="button"
            onClick={() => selectPhase(0)}
            className={cn(
              "cursor-pointer rounded-md py-1 transition-all",
              !isCompare
                ? "bg-card text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            Book View
          </button>
          <button
            type="button"
            onClick={() => selectPhase(1)}
            className={cn(
              "cursor-pointer rounded-md py-1 transition-all",
              isCompare
                ? "bg-card text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            Compare (2)
          </button>
        </div>

        <AnimatePresence mode="wait">
          {!isCompare ? (
            <motion.div
              key="book"
              initial={{ opacity: 0, scale: 0.96, rotateY: -8 }}
              animate={{ opacity: 1, scale: 1, rotateY: 0 }}
              exit={{ opacity: 0, scale: 0.96, rotateY: 8 }}
              transition={{ duration: 0.4 }}
              className="relative grid grid-cols-2 overflow-hidden rounded-xl border-2 border-stone-200 bg-[#fffaf5] p-1.5 shadow-md dark:border-stone-700 dark:bg-zinc-900"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-1/2 z-10 w-3.5 -translate-x-1/2 bg-gradient-to-r from-transparent via-black/30 to-transparent"
              />
              <img
                src="/images/showcase/wedding.jpg"
                alt="Left album page"
                className="aspect-[4/3] w-full rounded-l-lg object-cover pr-0.5"
              />
              <img
                src="/images/showcase/reception.jpg"
                alt="Right album page"
                className="aspect-[4/3] w-full rounded-r-lg object-cover pl-0.5"
              />
            </motion.div>
          ) : (
            <motion.div
              key="compare"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.35 }}
              className="grid grid-cols-2 gap-2"
            >
              <div className="relative overflow-hidden rounded-xl border border-border">
                <img
                  src="/images/showcase/haldi.jpg"
                  alt="Shot A"
                  className="aspect-[4/3] w-full object-cover opacity-75"
                />
                <span className="absolute bottom-1 left-1 rounded bg-black/60 px-1.5 py-0.5 text-[9px] text-white">
                  Shot A
                </span>
              </div>
              <div className="relative overflow-hidden rounded-xl border-2 border-emerald-500 shadow-sm ring-2 ring-emerald-300/60">
                <img
                  src="/images/showcase/prewedding.jpg"
                  alt="Shot B selected"
                  className="aspect-[4/3] w-full object-cover"
                />
                <span className="absolute bottom-1 left-1 inline-flex items-center gap-0.5 rounded bg-emerald-600 px-1.5 py-0.5 text-[9px] font-bold text-white">
                  <Check className="h-2.5 w-2.5" /> Best Shot
                </span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <PhaseCaption
        labels={labels}
        phase={phase}
        onSelect={selectPhase}
        accentBar="from-purple-500 to-indigo-500"
      />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Step 6 — Client Selection                                                  */
/* -------------------------------------------------------------------------- */
const CLIENT_SLIDES = [
  { src: "/images/showcase/sangeet.jpg", label: "Sangeet" },
  { src: "/images/showcase/mehandi.jpg", label: "Mehandi" },
  { src: "/images/showcase/haldi.jpg", label: "Haldi" },
];

function ClientSelectionAnimation() {
  const labels = [
    "Couple swipes photos 1-by-1 full-screen on phone or laptop",
    "Taps ❤️ Select & leaves retouching note if needed",
    "Clicks Final Submit Selection when finished",
  ];
  const { phase, selectPhase } = useGuidedPhases(labels, 2800);
  const slide = CLIENT_SLIDES[phase] ?? CLIENT_SLIDES[0]!;

  return (
    <div>
      <div className="space-y-2.5 rounded-xl border border-border/80 bg-background/95 p-3 shadow-2xs">
        <div className="relative overflow-hidden rounded-xl border border-border shadow-xs">
          <AnimatePresence mode="wait">
            <motion.div
              key={slide.label}
              initial={{ opacity: 0, x: 28 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -28 }}
              transition={{ duration: 0.35 }}
              className="relative aspect-[16/9] w-full"
            >
              <img
                src={slide.src}
                alt={slide.label}
                className="h-full w-full object-cover"
              />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-black/75 to-transparent" />
              <span className="absolute left-2 top-2 rounded-full bg-black/55 px-2 py-0.5 text-[10px] font-medium text-white backdrop-blur-xs">
                {slide.label} • Swipe ← →
              </span>
              <span
                className={cn(
                  "absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full text-white shadow-md transition-all",
                  phase >= 1 ? "scale-110 bg-rose-500" : "bg-black/45"
                )}
              >
                <Heart className={cn("h-3.5 w-3.5", phase >= 1 && "fill-current")} />
              </span>
              {phase >= 1 ? (
                <span className="absolute bottom-1.5 left-2 inline-flex items-center gap-1 rounded-full bg-white/95 px-2 py-0.5 text-[10px] font-medium text-stone-800 shadow-xs">
                  <MessageSquare className="h-2.5 w-2.5 text-rose-500" />
                  &quot;Lighten background slightly&quot;
                </span>
              ) : null}
            </motion.div>
          </AnimatePresence>
          <ChevronLeft className="pointer-events-none absolute left-1 top-1/2 h-4 w-4 -translate-y-1/2 text-white/85 drop-shadow" />
          <ChevronRight className="pointer-events-none absolute right-1 top-1/2 h-4 w-4 -translate-y-1/2 text-white/85 drop-shadow" />
        </div>

        <motion.div
          animate={phase === 2 ? { scale: [1, 1.03, 1] } : { scale: 1 }}
          className={cn(
            "flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold text-white shadow-xs transition-all",
            phase === 2
              ? "bg-gradient-to-r from-emerald-500 to-teal-500"
              : "bg-gradient-to-r from-rose-500 to-pink-500"
          )}
        >
          <CheckCircle2 className="h-3.5 w-3.5" />
          {phase === 2 ? "Final Selection Sent ✓" : "Final Submit Selection"}
        </motion.div>
      </div>

      <PhaseCaption
        labels={labels}
        phase={phase}
        onSelect={selectPhase}
        accentBar="from-pink-500 to-rose-500"
      />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Step 7 — Admin Accept & Smart PC Download                                  */
/* -------------------------------------------------------------------------- */
function AcceptDownloadAnimation() {
  const labels = [
    "Click Accept — album turns green & moves to Complete",
    "Credits deduct only now (200 selected = 200 credits)",
    "Download copies photos into matching folders (empty skipped)",
  ];
  const { phase, selectPhase } = useGuidedPhases(labels, 2800);
  const accepted = phase >= 1;
  const downloading = phase === 2;

  return (
    <div>
      <div className="space-y-2.5 rounded-xl border border-border/80 bg-background/95 p-3 shadow-2xs">
        <div
          className={cn(
            "flex items-center justify-between rounded-xl border px-3 py-2 text-xs transition-all duration-300",
            accepted
              ? "border-emerald-400 bg-emerald-50 text-emerald-800 shadow-xs dark:border-emerald-700 dark:bg-emerald-950/45 dark:text-emerald-200"
              : "border-border bg-card text-foreground"
          )}
        >
          <span className="font-semibold">
            {accepted ? "Accepted • Complete ✓" : "Client Submitted (200)"}
          </span>
          <span
            className={cn(
              "rounded-lg px-2.5 py-1 text-[10px] font-bold shadow-2xs",
              accepted
                ? "bg-emerald-600 text-white"
                : "bg-primary text-primary-foreground"
            )}
          >
            {accepted ? "-200 Cr" : "Accept"}
          </span>
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11px]">
            <span className="inline-flex items-center gap-1 font-semibold text-foreground">
              <Download className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              Save to PC Folders
            </span>
            <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
              {downloading ? "100% Saved ✓" : "Waiting..."}
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-secondary p-0.5">
            <motion.div
              animate={{ width: downloading ? "100%" : accepted ? "45%" : "0%" }}
              transition={{ duration: 0.7 }}
              className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-1.5 text-[10px] font-medium">
          <span className="flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50/75 px-2.5 py-1 text-emerald-800 dark:border-emerald-800/50 dark:bg-emerald-950/35 dark:text-emerald-200">
            <span>Haldi (62)</span>
            <Check className="h-3 w-3" />
          </span>
          <span className="flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50/75 px-2.5 py-1 text-emerald-800 dark:border-emerald-800/50 dark:bg-emerald-950/35 dark:text-emerald-200">
            <span>Wedding (90)</span>
            <Check className="h-3 w-3" />
          </span>
          <span className="flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50/75 px-2.5 py-1 text-emerald-800 dark:border-emerald-800/50 dark:bg-emerald-950/35 dark:text-emerald-200">
            <span>Pre-Wedding (48)</span>
            <Check className="h-3 w-3" />
          </span>
          <span className="flex items-center justify-between rounded-lg border border-dashed border-border bg-secondary/60 px-2.5 py-1 text-muted-foreground opacity-75">
            <span className="line-through">Mehandi (0)</span>
            <span className="text-[9px] font-semibold">Skipped</span>
          </span>
        </div>
      </div>

      <PhaseCaption
        labels={labels}
        phase={phase}
        onSelect={selectPhase}
        accentBar="from-emerald-500 to-teal-500"
      />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Stylish Journey Steps (Step 4 = WhatsApp, Step 5 = Book View & Compare)    */
/* -------------------------------------------------------------------------- */
type RoleKind = "admin" | "client" | "both";

const ROLE_META: Record<
  RoleKind,
  { label: string; className: string; icon: typeof Camera }
> = {
  admin: {
    label: "Studio Admin",
    icon: Camera,
    className:
      "bg-indigo-50 text-indigo-700 border-indigo-200/90 dark:bg-indigo-950/50 dark:text-indigo-300 dark:border-indigo-800/60",
  },
  client: {
    label: "Couple / Client",
    icon: Heart,
    className:
      "bg-rose-50 text-rose-700 border-rose-200/90 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800/60",
  },
  both: {
    label: "Admin & Client",
    icon: Users,
    className:
      "bg-purple-50 text-purple-700 border-purple-200/90 dark:bg-purple-950/50 dark:text-purple-300 dark:border-purple-800/60",
  },
};

interface JourneyStep {
  step: number;
  shortLabel: string;
  title: string;
  role: RoleKind;
  desc: string;
  points: string[];
  dotColor: string;
  topBar: string;
  glowTint: string;
  icon: typeof Wallet;
  renderDemo: () => ReactNode;
}

const JOURNEY_STEPS: JourneyStep[] = [
  {
    step: 1,
    shortLabel: "Wallet",
    title: "Studio Wallet",
    role: "admin",
    desc: "Photo upload & client browsing is 100% free. 1 Credit = 1 Client-Selected photo — deducted only when Admin clicks Accept.",
    points: [
      "Upload unlimited photos at ₹0 cost",
      "Clients browse galleries completely free",
      "Credits cut only after you click Accept",
    ],
    dotColor: "from-emerald-500 to-teal-500",
    topBar: "from-emerald-400 via-teal-400 to-emerald-500",
    glowTint: "from-emerald-500/8 via-transparent to-transparent",
    icon: Wallet,
    renderDemo: () => <WalletAnimation />,
  },
  {
    step: 2,
    shortLabel: "Create",
    title: "Create Album",
    role: "admin",
    desc: "Click New Album to set couple title, selection limit, Wedding Date, Romantic Note & Studio WhatsApp/Instagram footer.",
    points: [
      "Set couple name & max selection limit",
      "Add wedding date & romantic welcome note",
      "Show your Studio WhatsApp & Instagram",
    ],
    dotColor: "from-rose-500 to-pink-500",
    topBar: "from-rose-400 via-pink-400 to-rose-500",
    glowTint: "from-rose-500/8 via-transparent to-transparent",
    icon: FolderPlus,
    renderDemo: () => <CreateAlbumAnimation />,
  },
  {
    step: 3,
    shortLabel: "Upload",
    title: "Upload & Folders",
    role: "admin",
    desc: "Batch upload 100–1000+ photos at once and organize into Pre-Wedding, Haldi, Mehandi, Sangeet, Wedding, Reception (with left/right reorder).",
    points: [
      "Upload 100–1000+ photos in one batch",
      "Separate folders for each ceremony",
      "Reorder folders left or right anytime",
    ],
    dotColor: "from-amber-500 to-orange-500",
    topBar: "from-amber-400 via-orange-400 to-rose-400",
    glowTint: "from-amber-500/8 via-transparent to-transparent",
    icon: CloudUpload,
    renderDemo: () => <UploadFoldersAnimation />,
  },
  {
    step: 4,
    shortLabel: "WhatsApp",
    title: "Share on WhatsApp",
    role: "admin",
    desc: "Enable the guest link in Share settings, increase or decrease selection limit anytime, and send directly via Share on WhatsApp.",
    points: [
      "Turn private guest link ON with optional PIN",
      "Increase or decrease selection limit anytime",
      "1-click ready message via Share on WhatsApp",
    ],
    dotColor: "from-emerald-500 to-green-500",
    topBar: "from-emerald-400 via-green-400 to-teal-500",
    glowTint: "from-emerald-500/8 via-transparent to-transparent",
    icon: Share2,
    renderDemo: () => <ShareWhatsAppAnimation />,
  },
  {
    step: 5,
    shortLabel: "Book View",
    title: "Book View & Compare",
    role: "both",
    desc: "Preview real 2-page wedding album spreads in Book View, or check any 2 similar shots to Compare side-by-side.",
    points: [
      "Book View previews real printed 2-page spreads",
      "Tick any 2 similar photos to compare side-by-side",
      "Makes picking the sharpest shot effortless",
    ],
    dotColor: "from-purple-500 to-indigo-500",
    topBar: "from-purple-400 via-fuchsia-400 to-indigo-500",
    glowTint: "from-purple-500/10 via-transparent to-transparent",
    icon: BookOpen,
    renderDemo: () => <BookAndCompareAnimation />,
  },
  {
    step: 6,
    shortLabel: "Selection",
    title: "Client Selection",
    role: "client",
    desc: "Clients view full-screen (1-by-1 finger swipe on mobile), tap ❤️ Select, add retouching notes, view Book View, and tap Final Submit.",
    points: [
      "Swipe photos 1-by-1 easily on mobile",
      "Tap ❤️ Select & write retouching notes",
      "Tap Final Submit when selection is complete",
    ],
    dotColor: "from-pink-500 to-rose-500",
    topBar: "from-pink-400 via-rose-400 to-amber-400",
    glowTint: "from-pink-500/8 via-transparent to-transparent",
    icon: Heart,
    renderDemo: () => <ClientSelectionAnimation />,
  },
  {
    step: 7,
    shortLabel: "Accept",
    title: "Admin Accept & PC Download",
    role: "admin",
    desc: "Click Accept on the submitted album (turns green & marks Complete, deducts credits), then Download selected photos into matching non-empty folders on your PC.",
    points: [
      "Click Accept — album turns green & Complete",
      "Credits deduct only on this final confirmation",
      "Original photos copy into matching non-empty folders",
    ],
    dotColor: "from-emerald-500 to-teal-500",
    topBar: "from-emerald-400 via-teal-400 to-cyan-500",
    glowTint: "from-emerald-500/10 via-transparent to-transparent",
    icon: CheckCircle2,
    renderDemo: () => <AcceptDownloadAnimation />,
  },
];

export function WorkflowJourney() {
  const containerRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start 75%", "end 85%"],
  });
  const lineScale = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 30,
    restDelta: 0.001,
  });

  return (
    <MotionConfig reducedMotion="user">
      <section
        id="how-it-works"
        className="landing-glow-1 w-full py-14 scroll-mt-16 sm:py-20 lg:py-24"
      >
        <div className="mx-auto w-full max-w-6xl space-y-10 px-4 sm:px-6 lg:px-8">
          {/* Header + Role Legend + Quick-Jump Bar */}
          <div className="mx-auto max-w-3xl space-y-4 text-center">
            <p className="inline-flex items-center gap-1.5 rounded-full border border-rose-300/70 bg-white/80 px-3.5 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-rose-700 shadow-xs backdrop-blur-xs dark:border-rose-800/60 dark:bg-rose-950/40 dark:text-rose-300">
              <Sparkles className="h-3.5 w-3.5" />
              Easy Step-by-Step Guide
            </p>
            <h2 className="font-sans text-2xl font-bold tracking-tight text-foreground sm:text-3xl md:text-4xl">
              How Photexa Works —{" "}
              <span className="bg-gradient-to-r from-rose-500 via-purple-500 to-emerald-500 bg-clip-text text-transparent">
                Step 1 to Step 7
              </span>
            </h2>
            <p className="text-sm leading-relaxed text-stone-600 sm:text-base dark:text-stone-300">
              Follow the glowing line straight down — every card shows{" "}
              <strong>who does the step</strong> and a{" "}
              <strong>live interactive preview</strong>.
            </p>

            {/* Role Legend */}
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1 text-xs">
              {(["admin", "client", "both"] as RoleKind[]).map((key) => {
                const meta = ROLE_META[key];
                const RoleIcon = meta.icon;
                return (
                  <span
                    key={key}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-semibold shadow-2xs",
                      meta.className
                    )}
                  >
                    <RoleIcon className="h-3.5 w-3.5" />
                    {meta.label}
                  </span>
                );
              })}
            </div>

            {/* Stylish Quick-Jump Pills */}
            <div className="flex flex-wrap items-center justify-center gap-1.5 pt-2">
              {JOURNEY_STEPS.map((item) => (
                <a
                  key={item.step}
                  href={`#workflow-step-${item.step}`}
                  className="inline-flex items-center gap-1.5 rounded-full border border-border/80 bg-white/80 px-2.5 py-1 text-[11px] font-semibold text-foreground shadow-2xs backdrop-blur-xs transition-all hover:-translate-y-0.5 hover:border-rose-300 hover:bg-rose-50 dark:bg-zinc-900/80 dark:hover:border-rose-600/60 dark:hover:bg-rose-950/30"
                >
                  <span
                    className={cn(
                      "flex h-4 w-4 items-center justify-center rounded-full bg-gradient-to-br text-[9px] font-bold text-white",
                      item.dotColor
                    )}
                  >
                    {item.step}
                  </span>
                  {item.shortLabel}
                </a>
              ))}
            </div>
          </div>

          {/* Straight Connected Vertical Spine */}
          <div ref={containerRef} className="relative">
            {/* Static subtle track */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-6 bottom-6 left-5 w-1 -translate-x-1/2 rounded-full bg-gradient-to-b from-border/40 via-border to-border/40 sm:left-6"
            />
            {/* Glowing scroll-filled line */}
            <motion.div
              aria-hidden="true"
              style={{ scaleY: lineScale, transformOrigin: "top center" }}
              className="pointer-events-none absolute top-6 bottom-6 left-5 w-1 -translate-x-1/2 rounded-full bg-gradient-to-b from-emerald-400 via-rose-500 to-purple-500 shadow-[0_0_16px_rgba(244,63,94,0.45)] sm:left-6"
            />

            <div className="space-y-6 sm:space-y-8">
              {JOURNEY_STEPS.map((item, idx) => {
                const roleMeta = ROLE_META[item.role];
                const RoleIcon = roleMeta.icon;
                const StepIcon = item.icon;
                const isLast = idx === JOURNEY_STEPS.length - 1;

                return (
                  <div
                    key={item.step}
                    id={`workflow-step-${item.step}`}
                    className="relative pl-14 scroll-mt-24 sm:pl-18"
                  >
                    {/* Glowing Gradient Step Badge Node */}
                    <div
                      className={cn(
                        "absolute top-7 left-0 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br text-sm font-bold text-white shadow-[0_8px_24px_-4px_rgba(0,0,0,0.3)] ring-4 ring-background sm:h-12 sm:w-12 sm:text-base",
                        item.dotColor
                      )}
                    >
                      {item.step}
                    </div>

                    {/* Luxury Glassmorphic Step Card */}
                    <motion.div
                      initial={{ opacity: 0, y: 22 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, amount: 0.2 }}
                      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                      className="group relative overflow-hidden rounded-3xl border border-white/70 bg-white/88 shadow-[0_14px_40px_-14px_rgba(31,20,56,0.16)] backdrop-blur-md transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_22px_50px_-14px_rgba(147,51,234,0.2)] dark:border-white/10 dark:bg-gradient-to-br dark:from-zinc-900/90 dark:to-zinc-950/90"
                    >
                      {/* Top Color Accent Rim */}
                      <div
                        aria-hidden="true"
                        className={cn("h-1 w-full bg-gradient-to-r", item.topBar)}
                      />

                      {/* Subtle Ambient Corner Glow */}
                      <div
                        aria-hidden="true"
                        className={cn(
                          "pointer-events-none absolute inset-0 bg-gradient-to-br",
                          item.glowTint
                        )}
                      />

                      {/* Oversized Watermark Step Number */}
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute right-5 top-2 select-none font-sans text-7xl font-black tracking-tighter text-foreground/[0.035] sm:text-8xl"
                      >
                        0{item.step}
                      </span>

                      <div className="relative grid grid-cols-1 items-center gap-6 p-5 sm:p-7 lg:grid-cols-12 lg:gap-8">
                        {/* LEFT: Plain-Language Explanation */}
                        <div className="space-y-3.5 lg:col-span-6">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary/90 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-foreground">
                              <StepIcon className="h-3.5 w-3.5 text-rose-500" />
                              Step {item.step} of 7
                            </span>
                            <span
                              className={cn(
                                "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold",
                                roleMeta.className
                              )}
                            >
                              <RoleIcon className="h-3 w-3" />
                              {roleMeta.label}
                            </span>
                          </div>

                          <h3 className="font-sans text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                            {item.title}
                          </h3>

                          <p className="text-sm leading-relaxed text-stone-600 dark:text-stone-300">
                            {item.desc}
                          </p>

                          <ul className="space-y-2 pt-1 text-xs font-medium text-foreground sm:text-sm">
                            {item.points.map((point) => (
                              <li key={point} className="flex items-start gap-2.5">
                                <span className="mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                                  <Check className="h-3 w-3" />
                                </span>
                                <span>{point}</span>
                              </li>
                            ))}
                          </ul>
                        </div>

                        {/* RIGHT: Stylish Guided Interactive Preview Frame */}
                        <div className="rounded-2xl border border-border/75 bg-card/85 p-3.5 shadow-inner backdrop-blur-xs sm:p-4 lg:col-span-6">
                          <p className="mb-2.5 flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                            <span className="inline-flex items-center gap-1.5">
                              <span
                                className={cn(
                                  "h-2 w-2 animate-pulse rounded-full bg-gradient-to-r",
                                  item.dotColor
                                )}
                              />
                              Live Preview
                            </span>
                            <span>Tap bar below to jump</span>
                          </p>
                          {item.renderDemo()}
                        </div>
                      </div>
                    </motion.div>

                    {/* Styled Connector Badge to Next Step */}
                    {!isLast ? (
                      <div className="mt-3.5 flex items-center gap-2 pl-2">
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-white/85 px-3 py-1 text-[11px] font-semibold text-muted-foreground shadow-2xs backdrop-blur-xs dark:bg-zinc-900/80">
                          <ArrowDown className="h-3.5 w-3.5 text-rose-500" />
                          Next:{" "}
                          <span className="text-foreground">
                            Step {item.step + 1} —{" "}
                            {JOURNEY_STEPS[idx + 1]?.title}
                          </span>
                        </span>
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Stylish Completion CTA */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.4 }}
            className="relative overflow-hidden rounded-3xl border border-emerald-300/70 bg-gradient-to-r from-emerald-50 via-white to-teal-50 p-6 shadow-md sm:flex sm:items-center sm:justify-between sm:gap-6 sm:p-8 dark:border-emerald-800/60 dark:from-emerald-950/50 dark:via-zinc-950 dark:to-teal-950/40"
          >
            <div className="space-y-1 text-center sm:text-left">
              <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="h-4 w-4" />
                Simple &amp; Complete
              </p>
              <h3 className="font-sans text-xl font-bold text-foreground sm:text-2xl">
                Ready to deliver your next wedding album?
              </h3>
              <p className="text-sm text-stone-600 dark:text-stone-300">
                Start free with 300 selected photo credits — no card required.
              </p>
            </div>
            <div className="mt-4 flex shrink-0 flex-wrap items-center justify-center gap-2.5 sm:mt-0">
              <Button asChild>
                <Link href="/register">Get Started Free</Link>
              </Button>
              <Button variant="outline" asChild>
                <a href="#album-demo">Replay Demo ↑</a>
              </Button>
            </div>
          </motion.div>
        </div>
      </section>
    </MotionConfig>
  );
}
