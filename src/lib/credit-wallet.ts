export interface CreditPack {
  id: string;
  name: string;
  badge?: string;
  priceInr: number;
  credits: number;
  perPhotoRate: string;
  description: string;
}

export const CREDIT_PACKS: CreditPack[] = [
  {
    id: "starter",
    name: "Starter Recharge",
    priceInr: 499,
    credits: 300,
    perPhotoRate: "~₹1.66 / selected photo",
    description: "Great for trying out 1–2 wedding galleries with zero expiry.",
  },
  {
    id: "season",
    name: "Season Pack",
    badge: "Popular",
    priceInr: 1499,
    credits: 1200,
    perPhotoRate: "~₹1.24 / selected photo",
    description: "Built for peak wedding season — covers multiple full weddings.",
  },
  {
    id: "pro",
    name: "Pro Studio Pack",
    priceInr: 4999,
    credits: 5000,
    perPhotoRate: "~₹0.99 / selected photo",
    description: "Lowest per-photo rate for busy photography studios.",
  },
];

const WALLET_CREDITS_KEY = "lumiere_wallet_credits";
const WALLET_DEDUCTIONS_KEY = "lumiere_wallet_deductions";
const ACCEPTED_ALBUMS_KEY = "lumiere_accepted_albums";
export const WALLET_UPDATED_EVENT = "lumiere-wallet-updated";
export const ALBUM_ACCEPTED_EVENT = "lumiere-album-accepted";
const DEFAULT_TRIAL_CREDITS = 300;

export function getWalletCredits(): number {
  if (typeof window === "undefined") return DEFAULT_TRIAL_CREDITS;
  try {
    const raw = window.localStorage.getItem(WALLET_CREDITS_KEY);
    if (raw === null) return DEFAULT_TRIAL_CREDITS;
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed >= 0
      ? Math.floor(parsed)
      : DEFAULT_TRIAL_CREDITS;
  } catch {
    return DEFAULT_TRIAL_CREDITS;
  }
}

export function setWalletCredits(credits: number): number {
  const safe = Math.max(0, Math.floor(credits));
  if (typeof window === "undefined") return safe;
  try {
    window.localStorage.setItem(WALLET_CREDITS_KEY, String(safe));
    window.dispatchEvent(
      new CustomEvent(WALLET_UPDATED_EVENT, { detail: { credits: safe } })
    );
  } catch {
    // Ignore storage errors
  }
  return safe;
}

export function addWalletCredits(amount: number): number {
  const current = getWalletCredits();
  return setWalletCredits(current + Math.max(0, Math.floor(amount)));
}

function readDeductionMap(): Record<string, number> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(WALLET_DEDUCTIONS_KEY);
    return raw ? (JSON.parse(raw) as Record<string, number>) : {};
  } catch {
    return {};
  }
}

/**
 * Deducts credits ONLY when client performs "Final Submit".
 * Normal uploading, viewing, and heart-toggling remain 100% free.
 * Tracks already-deducted count per album so reopening and resubmitting only charges incremental additions.
 */
export function deductCreditsOnFinalSubmit(
  albumId: string,
  selectedCount: number
): { deducted: number; remaining: number } {
  const current = getWalletCredits();
  if (!albumId || selectedCount <= 0) {
    return { deducted: 0, remaining: current };
  }

  const map = readDeductionMap();
  const alreadyCharged = map[albumId] ?? 0;
  const toDeduct = Math.max(0, selectedCount - alreadyCharged);
  if (toDeduct === 0) {
    return { deducted: 0, remaining: current };
  }

  const nextBalance = setWalletCredits(current - toDeduct);
  if (typeof window !== "undefined") {
    try {
      const nextMap = { ...map, [albumId]: alreadyCharged + toDeduct };
      window.localStorage.setItem(
        WALLET_DEDUCTIONS_KEY,
        JSON.stringify(nextMap)
      );
    } catch {
      // Ignore storage errors
    }
  }
  return { deducted: toDeduct, remaining: nextBalance };
}

function readAcceptedMap(): Record<string, boolean> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(ACCEPTED_ALBUMS_KEY);
    return raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
  } catch {
    return {};
  }
}

export function isAlbumSubmissionAccepted(albumId: string): boolean {
  if (!albumId) return false;
  return Boolean(readAcceptedMap()[albumId]);
}

export function acceptAlbumSubmission(
  albumId: string,
  selectedCount: number
): { deducted: number; remaining: number } {
  const result = deductCreditsOnFinalSubmit(albumId, selectedCount);
  if (typeof window !== "undefined" && albumId) {
    try {
      const nextMap = { ...readAcceptedMap(), [albumId]: true };
      window.localStorage.setItem(ACCEPTED_ALBUMS_KEY, JSON.stringify(nextMap));
      window.dispatchEvent(
        new CustomEvent(ALBUM_ACCEPTED_EVENT, { detail: { albumId } })
      );
    } catch {
      // Ignore storage errors
    }
  }
  return result;
}
