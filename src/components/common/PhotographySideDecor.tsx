"use client";

import { Camera, Heart, Sparkles } from "lucide-react";

export function formatAdminDisplayName(
  user?: { name?: string | null; email?: string | null } | null
): string {
  const rawName = user?.name?.trim();
  if (rawName) return rawName;

  const emailLocal = user?.email?.split("@")[0]?.trim();
  if (emailLocal) {
    return emailLocal
      .replace(/[._-]+/g, " ")
      .replace(/\b\w/g, (ch) => ch.toUpperCase());
  }

  return "Admin";
}

interface PhotographySideDecorProps {
  adminName?: string;
}

/**
 * Decorative left & right wedding-photography polaroid frames (interactive on hover)
 * plus softly blended bottom-left / bottom-right photography studio artwork.
 */
export function PhotographySideDecor() {
  return (
    <>
      {/* Left Side Photography Moment Frames (move & straighten on cursor hover) */}
      <aside
        aria-hidden="true"
        className="pointer-events-none fixed left-4 top-28 z-10 hidden w-40 flex-col gap-6 2xl:flex"
      >
        <div className="pointer-events-auto animate-float-gentle -rotate-6 cursor-default rounded-2xl border border-rose-200/80 bg-white/90 p-2.5 shadow-lg backdrop-blur-xs transition-all duration-300 ease-out hover:-translate-y-2 hover:translate-x-1 hover:rotate-0 hover:scale-105 hover:shadow-xl dark:border-stone-800 dark:bg-card/90">
          <div className="relative flex aspect-[4/3] flex-col items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-rose-100 via-pink-50 to-amber-50 dark:from-rose-950/60 dark:via-zinc-900 dark:to-amber-950/30">
            <Camera className="h-7 w-7 text-rose-500/80" />
            <span className="mt-1 text-[10px] font-medium tracking-wide text-rose-800/80 dark:text-rose-200">
              Candid Shots
            </span>
            <span className="absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-rose-500 text-white shadow-xs">
              <Heart className="h-2.5 w-2.5 fill-current" />
            </span>
          </div>
          <p className="mt-2 text-center font-sans text-[11px] font-medium text-stone-600 dark:text-stone-300">
            Pre-Wedding ✨
          </p>
        </div>

        <div
          className="pointer-events-auto animate-float-gentle rotate-3 cursor-default rounded-2xl border border-amber-200/80 bg-white/90 p-2.5 shadow-lg backdrop-blur-xs transition-all duration-300 ease-out hover:-translate-y-2 hover:translate-x-1 hover:rotate-0 hover:scale-105 hover:shadow-xl dark:border-stone-800 dark:bg-card/90"
          style={{ animationDelay: "0.7s" }}
        >
          <div className="flex aspect-[4/3] flex-col items-center justify-center rounded-xl bg-gradient-to-br from-amber-50 via-rose-50 to-stone-100 dark:from-amber-950/40 dark:via-zinc-900 dark:to-stone-900">
            <Sparkles className="h-6 w-6 text-amber-500/80" />
            <span className="mt-1 text-[10px] font-medium text-amber-900/80 dark:text-amber-200">
              Haldi &amp; Sangeet
            </span>
          </div>
          <p className="mt-2 text-center font-sans text-[11px] font-medium text-stone-600 dark:text-stone-300">
            Golden Moments
          </p>
        </div>
      </aside>

      {/* Right Side Photography Selection Frames (move & straighten on cursor hover) */}
      <aside
        aria-hidden="true"
        className="pointer-events-none fixed right-4 top-28 z-10 hidden w-40 flex-col gap-6 2xl:flex"
      >
        <div
          className="pointer-events-auto animate-float-gentle rotate-6 cursor-default rounded-2xl border border-rose-200/80 bg-white/90 p-2.5 shadow-lg backdrop-blur-xs transition-all duration-300 ease-out hover:-translate-x-1 hover:-translate-y-2 hover:rotate-0 hover:scale-105 hover:shadow-xl dark:border-stone-800 dark:bg-card/90"
          style={{ animationDelay: "0.4s" }}
        >
          <div className="relative flex aspect-[4/3] flex-col items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-pink-100 via-rose-50 to-emerald-50 dark:from-rose-950/50 dark:via-zinc-900 dark:to-emerald-950/30">
            <Heart className="h-7 w-7 fill-rose-500 text-rose-500" />
            <span className="mt-1 text-[10px] font-medium text-rose-900/80 dark:text-rose-200">
              Selected Shot
            </span>
          </div>
          <p className="mt-2 text-center font-sans text-[11px] font-medium text-stone-600 dark:text-stone-300">
            Bride &amp; Groom 💕
          </p>
        </div>

        <div
          className="pointer-events-auto animate-float-gentle -rotate-3 cursor-default rounded-2xl border border-emerald-200/80 bg-white/90 p-2.5 shadow-lg backdrop-blur-xs transition-all duration-300 ease-out hover:-translate-x-1 hover:-translate-y-2 hover:rotate-0 hover:scale-105 hover:shadow-xl dark:border-stone-800 dark:bg-card/90"
          style={{ animationDelay: "1.1s" }}
        >
          <div className="flex aspect-[4/3] flex-col items-center justify-center rounded-xl bg-gradient-to-br from-emerald-50 via-stone-50 to-rose-50 dark:from-emerald-950/40 dark:via-zinc-900 dark:to-rose-950/30">
            <Camera className="h-6 w-6 text-emerald-600/80 dark:text-emerald-400" />
            <span className="mt-1 text-[10px] font-medium text-emerald-900/80 dark:text-emerald-200">
              Album Ready
            </span>
          </div>
          <p className="mt-2 text-center font-sans text-[11px] font-medium text-stone-600 dark:text-stone-300">
            Wedding Story
          </p>
        </div>
      </aside>

      {/* Bottom-Left Blended Dark Editorial Photographer Shooting Couple */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed bottom-0 left-0 z-0 hidden h-72 w-80 overflow-hidden opacity-65 xl:block dark:opacity-55"
        style={{
          maskImage:
            "radial-gradient(ellipse at 22% 88%, black 38%, transparent 80%)",
          WebkitMaskImage:
            "radial-gradient(ellipse at 22% 88%, black 38%, transparent 80%)",
        }}
      >
        <svg
          viewBox="0 0 320 260"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="h-full w-full"
        >
          <defs>
            <radialGradient id="studioWarmGlow" cx="55%" cy="48%" r="55%">
              <stop offset="0%" stopColor="#fbbf24" stopOpacity="0.45" />
              <stop offset="55%" stopColor="#be123c" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#1c1917" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="darkSilhouette" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#292524" stopOpacity="0.92" />
              <stop offset="100%" stopColor="#0c0a09" stopOpacity="0.96" />
            </linearGradient>
            <linearGradient id="lensGlassLeft" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.5" />
              <stop offset="50%" stopColor="#1e1b4b" stopOpacity="0.85" />
              <stop offset="100%" stopColor="#f43f5e" stopOpacity="0.4" />
            </linearGradient>
          </defs>

          <circle cx="170" cy="135" r="115" fill="url(#studioWarmGlow)" />

          {/* Viewfinder framing corner marks */}
          <path
            d="M175 70H192M175 70V87M278 70H261M278 70V87M175 182H192M175 182V165M278 182H261M278 182V165"
            stroke="#44403c"
            strokeOpacity="0.45"
            strokeWidth="1.5"
          />

          {/* Distant romantic couple silhouette being captured */}
          <circle cx="215" cy="112" r="11" fill="#44403c" fillOpacity="0.55" />
          <path
            d="M198 175C198 148 205 130 215 130C225 130 232 148 232 175H198Z"
            fill="#44403c"
            fillOpacity="0.55"
          />
          <circle cx="241" cy="118" r="10" fill="#57534e" fillOpacity="0.55" />
          <path
            d="M226 175C226 150 232 134 242 134C252 134 260 152 264 175H226Z"
            fill="#57534e"
            fillOpacity="0.5"
          />

          {/* Foreground dark photographer holding pro DSLR */}
          <circle cx="78" cy="126" r="22" fill="url(#darkSilhouette)" />
          <path
            d="M32 260V192C32 164 52 148 78 148H96C120 148 136 164 138 192L142 260H32Z"
            fill="url(#darkSilhouette)"
          />
          {/* Arm raising camera */}
          <path
            d="M95 162L126 146L134 158L104 178Z"
            fill="#1c1917"
          />
          {/* Pro DSLR body & telephoto lens */}
          <rect x="98" y="122" width="44" height="30" rx="5" fill="#0c0a09" />
          <rect x="108" y="115" width="18" height="9" rx="2" fill="#1c1917" />
          <rect x="140" y="125" width="32" height="22" rx="3" fill="#1c1917" />
          <rect x="152" y="125" width="4" height="22" fill="#44403c" />
          <ellipse cx="172" cy="136" rx="4" ry="10" fill="url(#lensGlassLeft)" />
        </svg>
      </div>

      {/* Bottom-Right Blended Dark Realistic 85mm Studio Lens & Camera */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed bottom-0 right-0 z-0 hidden h-72 w-80 overflow-hidden opacity-65 xl:block dark:opacity-55"
        style={{
          maskImage:
            "radial-gradient(ellipse at 78% 88%, black 38%, transparent 80%)",
          WebkitMaskImage:
            "radial-gradient(ellipse at 78% 88%, black 38%, transparent 80%)",
        }}
      >
        <svg
          viewBox="0 0 320 260"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="h-full w-full"
        >
          <defs>
            <radialGradient id="lensOptic" cx="40%" cy="38%" r="60%">
              <stop offset="0%" stopColor="#7dd3fc" stopOpacity="0.45" />
              <stop offset="35%" stopColor="#312e81" stopOpacity="0.9" />
              <stop offset="70%" stopColor="#18181b" stopOpacity="0.98" />
              <stop offset="100%" stopColor="#be123c" stopOpacity="0.45" />
            </radialGradient>
            <linearGradient id="metalBody" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#3f3f46" />
              <stop offset="50%" stopColor="#18181b" />
              <stop offset="100%" stopColor="#09090b" />
            </linearGradient>
          </defs>

          {/* Tilted dark wedding film print behind camera */}
          <g transform="rotate(-14 115 165)">
            <rect
              x="54"
              y="112"
              width="98"
              height="122"
              rx="8"
              fill="#1c1917"
              fillOpacity="0.82"
              stroke="#44403c"
              strokeWidth="1.5"
            />
            <rect x="64" y="122" width="78" height="84" rx="4" fill="#292524" />
            <path
              d="M93 158C93 152 100 149 103 154C106 149 113 152 113 158C113 166 103 173 103 173C103 173 93 166 93 158Z"
              fill="#e11d48"
              fillOpacity="0.75"
            />
          </g>

          {/* Pro DSLR Camera Silhouette */}
          <rect
            x="128"
            y="104"
            width="156"
            height="118"
            rx="16"
            fill="url(#metalBody)"
          />
          <path
            d="M174 104L188 82H234L246 104H174Z"
            fill="#18181b"
          />
          {/* Shutter dial & red accent ring */}
          <circle cx="156" cy="98" r="8" fill="#27272a" />
          <circle
            cx="210"
            cy="163"
            r="52"
            fill="#09090b"
            stroke="#52525b"
            strokeWidth="3"
          />
          <circle
            cx="210"
            cy="163"
            r="44"
            stroke="#e11d48"
            strokeOpacity="0.75"
            strokeWidth="1.8"
          />
          <circle cx="210" cy="163" r="39" fill="url(#lensOptic)" />
          {/* Realistic aperture iris blades */}
          <circle
            cx="210"
            cy="163"
            r="24"
            stroke="#e4e4e7"
            strokeOpacity="0.22"
            strokeWidth="1.2"
            strokeDasharray="8 5"
          />
          <circle cx="210" cy="163" r="14" fill="#09090b" fillOpacity="0.75" />
          {/* Specular glass highlights */}
          <ellipse
            cx="196"
            cy="148"
            rx="10"
            ry="5"
            transform="rotate(-32 196 148)"
            fill="#ffffff"
            fillOpacity="0.35"
          />
          <circle cx="224" cy="176" r="3.5" fill="#fb7185" fillOpacity="0.45" />
        </svg>
      </div>
    </>
  );
}

/**
 * Compact welcome pill & tilted mini photography card strip shown inside the Admin header.
 */
export function AdminWelcomeStrip({ adminName }: PhotographySideDecorProps) {
  const displayName = adminName?.trim() || "Admin";
  return (
    <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border/60 bg-card/45 px-4 py-2.5 dark:border-border/60 dark:bg-card/40">
      <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm">
        <Sparkles className="h-3.5 w-3.5 text-muted-foreground" />
        <span className="font-normal text-muted-foreground">
          Welcome to{" "}
          <span className="font-medium text-foreground">{displayName}</span>
        </span>
        <span className="hidden text-muted-foreground/60 sm:inline">•</span>
        <span className="hidden text-xs text-muted-foreground/80 sm:inline">
          Wedding Gallery Studio
        </span>
      </div>

      {/* Subtle Mini Photography Polaroid Pair */}
      <div className="flex items-center gap-2">
        <div className="-rotate-6 rounded-lg border border-border/70 bg-white/80 p-1 shadow-xs transition-transform duration-300 hover:-translate-y-0.5 hover:rotate-0 dark:border-stone-800 dark:bg-zinc-900">
          <div className="flex h-7 w-9 items-center justify-center rounded-md bg-rose-50 dark:bg-rose-950/60">
            <Camera className="h-3.5 w-3.5 text-rose-500/80" />
          </div>
        </div>
        <div className="rotate-6 rounded-lg border border-border/70 bg-white/80 p-1 shadow-xs transition-transform duration-300 hover:-translate-y-0.5 hover:rotate-0 dark:border-stone-800 dark:bg-zinc-900">
          <div className="flex h-7 w-9 items-center justify-center rounded-md bg-amber-50 dark:bg-amber-950/50">
            <Heart className="h-3.5 w-3.5 fill-rose-500/80 text-rose-500/80" />
          </div>
        </div>
      </div>
    </div>
  );
}
