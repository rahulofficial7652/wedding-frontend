"use client";

import {
  AlertCircle,
  BookOpen,
  Camera,
  CheckCircle2,
  Clock,
  Columns2,
  Download,
  Eye,
  Heart,
  Images,
  Instagram,
  Loader2,
  Lock,
  MessageCircle,
  Play,
  Send,
  X,
} from "lucide-react";
import dynamic from "next/dynamic";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { CelebrationBoom } from "@/components/common/CelebrationBoom";
import { EmptyState } from "@/components/common/EmptyState";
import { PhotoGridSkeleton } from "@/components/common/PageSkeleton";
import { AnimatedThemeToggler } from "@/components/ui/animated-theme-toggler";
import { PhotoMasonryGrid } from "@/components/photos/PhotoMasonryGrid";

const AlbumBookViewDialog = dynamic(
  () =>
    import("@/components/photos/AlbumBookViewDialog").then(
      (mod) => mod.AlbumBookViewDialog
    ),
  { ssr: false }
);

const ComparePhotosDialog = dynamic(
  () =>
    import("@/components/photos/ComparePhotosDialog").then(
      (mod) => mod.ComparePhotosDialog
    ),
  { ssr: false }
);

const LightboxModal = dynamic(
  () =>
    import("@/components/photos/LightboxModal").then(
      (mod) => mod.LightboxModal
    ),
  { ssr: false }
);
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  usePublicSharedAlbum,
  useSubmitPublicSelection,
} from "@/hooks/useAlbums";
import {
  useInfinitePublicAlbumPhotos,
  useUpdatePublicPhotoSelection,
} from "@/hooks/usePhotos";
import { getAlbumStory } from "@/lib/album-story";
import { cn, formatDate, triggerFileDownload } from "@/lib/utils";
import { ApiError } from "@/types/api.types";
import type { ClientPhotoResponseDTO, SelectionState } from "@/types/photo.types";

const PAGE_SIZE = 100;

const GUEST_FILTERS: Array<{ label: string; value: SelectionState | "ALL" }> = [
  { label: "All Photos", value: "ALL" },
  { label: "Selected", value: "SELECT" },
  { label: "Approved", value: "APPROVED" },
  { label: "Unselected", value: "PENDING" },
];

export default function PublicShareGalleryPage() {
  const params = useParams<{ token: string }>();
  const token = typeof params.token === "string" ? params.token : "";

  const [statusFilter, setStatusFilter] = useState<SelectionState | "ALL">(
    "ALL"
  );
  const loadMoreRef = useRef<HTMLDivElement | null>(null);
  const [selectedForDownload, setSelectedForDownload] = useState<Set<string>>(
    new Set()
  );
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [slideshowActive, setSlideshowActive] = useState(false);
  const [compareOpen, setCompareOpen] = useState(false);
  const [bookViewOpen, setBookViewOpen] = useState(false);
  const [submitBoomKey, setSubmitBoomKey] = useState(0);
  const [showThankYouCard, setShowThankYouCard] = useState(false);
  const submitBoomTimerRef = useRef<number | null>(null);
  const [downloadingBatch, setDownloadingBatch] = useState(false);
  const [submitModalOpen, setSubmitModalOpen] = useState(false);
  const [selectionAlert, setSelectionAlert] = useState<string | null>(null);

  const {
    data: sharedAlbum,
    isLoading: albumLoading,
    isError: albumError,
    error: albumErrorObj,
    refetch: refetchSharedAlbum,
  } = usePublicSharedAlbum(token);

  const activeFilter = statusFilter === "ALL" ? undefined : statusFilter;

  const {
    data: photosPages,
    isLoading: photosLoading,
    isFetching: photosFetching,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
  } = useInfinitePublicAlbumPhotos(
    token,
    PAGE_SIZE,
    activeFilter,
    Boolean(sharedAlbum)
  );

  useEffect(() => {
    const target = loadMoreRef.current;
    if (!target || !hasNextPage) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !isFetchingNextPage) {
          void fetchNextPage();
        }
      },
      { rootMargin: "320px" }
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [fetchNextPage, hasNextPage, isFetchingNextPage]);

  const selectionMutation = useUpdatePublicPhotoSelection(token);
  const submitSelectionMutation = useSubmitPublicSelection(token);

  const rawPhotos = useMemo(
    () => photosPages?.pages.flatMap((pageData) => pageData.content) ?? [],
    [photosPages]
  );
  // Frontend safety filter on top of backend selectionState filtering (backend remains source of truth)
  const photos = useMemo(
    () =>
      statusFilter === "ALL"
        ? rawPhotos
        : rawPhotos.filter((photo) => photo.selectionState === statusFilter),
    [rawPhotos, statusFilter]
  );
  const totalElements = photosPages?.pages[0]?.totalElements ?? 0;
  const allowDownload = Boolean(sharedAlbum?.allowDownload);
  const allowSelection = Boolean(sharedAlbum?.allowSelection);
  const isSelectionSubmitted = Boolean(sharedAlbum?.selectionSubmitted);
  const isSelectionLocked = isSelectionSubmitted || !allowSelection;

  const selectedCount = sharedAlbum?.selectedCount ?? 0;
  const totalPhotosCount = sharedAlbum?.totalPhotos ?? totalElements;
  const maxSelectionLimit = sharedAlbum?.maxSelectionLimit ?? null;
  const limitReached =
    maxSelectionLimit !== null && selectedCount >= maxSelectionLimit;

  const handleToggleDownloadSelect = (photoId: string) => {
    setSelectedForDownload((prev) => {
      const next = new Set(prev);
      if (next.has(photoId)) {
        next.delete(photoId);
      } else {
        next.add(photoId);
      }
      return next;
    });
  };

  const handleSelectionUpdate = async (
    photoId: string,
    status: SelectionState,
    comment?: string | null
  ) => {
    if (isSelectionLocked) {
      const msg = isSelectionSubmitted
        ? "Selection is already submitted and locked."
        : "Selection is currently disabled for this gallery.";
      setSelectionAlert(msg);
      toast.error(msg, { id: "selection-locked" });
      return;
    }

    const safeStatus: SelectionState =
      status === "SELECT" || status === "PENDING" ? status : "SELECT";
    const existing = rawPhotos.find((p) => p.id === photoId);
    const isNewlySelecting =
      safeStatus === "SELECT" && existing?.selectionState !== "SELECT";

    // Frontend pre-validation (backend remains final authority)
    if (
      isNewlySelecting &&
      maxSelectionLimit !== null &&
      selectedCount >= maxSelectionLimit
    ) {
      const msg = `Maximum photo selection limit (${maxSelectionLimit}) reached.`;
      setSelectionAlert(msg);
      toast.error(msg, { id: "selection-limit" });
      void refetchSharedAlbum();
      return;
    }

    setSelectionAlert(null);
    try {
      await selectionMutation.mutateAsync({
        photoId,
        status: safeStatus,
        comment,
      });
    } catch (error) {
      if (
        error instanceof ApiError &&
        (error.errorCode === "SELECTION_LIMIT_REACHED" ||
          error.errorCode === "SELECTION_LOCKED")
      ) {
        setSelectionAlert(error.message);
      }
      throw error;
    }
  };

  const handleQuickToggle = (
    photo: ClientPhotoResponseDTO,
    next: SelectionState
  ) => {
    void handleSelectionUpdate(photo.id, next, photo.clientComment ?? null).catch(
      () => {
        // Error feedback & rollback handled by mutation and selectionAlert
      }
    );
  };

  const handleConfirmSubmitSelection = async () => {
    try {
      await submitSelectionMutation.mutateAsync();
      setSubmitModalOpen(false);
      setSelectionAlert(null);
      if (submitBoomTimerRef.current !== null) {
        window.clearTimeout(submitBoomTimerRef.current);
      }
      setSubmitBoomKey((prev) => prev + 1);
      setShowThankYouCard(true);
      submitBoomTimerRef.current = window.setTimeout(() => {
        setSubmitBoomKey(0);
      }, 3400);
    } catch {
      // Error feedback handled by mutation onError toast
    }
  };

  const handleBulkDownloadSelected = async () => {
    const targets =
      selectedForDownload.size > 0
        ? photos.filter((p) => selectedForDownload.has(p.id) && p.thumbnailUrl)
        : photos.filter((p) => Boolean(p.thumbnailUrl));

    if (targets.length === 0) return;

    setDownloadingBatch(true);
    toast.info(
      `Downloading ${targets.length} ${targets.length === 1 ? "photo" : "photos"}...`
    );
    try {
      for (const photo of targets) {
        if (photo.thumbnailUrl) {
          await triggerFileDownload(photo.thumbnailUrl, photo.originalFileName);
          await new Promise((resolve) => window.setTimeout(resolve, 250));
        }
      }
    } finally {
      setDownloadingBatch(false);
    }
  };

  if (albumLoading) {
    return (
      <div className="min-h-screen bg-background">
        <div className="mx-auto max-w-7xl space-y-8 px-4 py-12 sm:px-6 lg:px-8">
          <div className="space-y-3 text-center">
            <div className="mx-auto h-8 w-64 animate-shimmer rounded-lg bg-muted" />
            <div className="mx-auto h-4 w-44 animate-shimmer rounded-lg bg-muted" />
          </div>
          <PhotoGridSkeleton count={12} />
        </div>
      </div>
    );
  }

  if (albumError || !sharedAlbum) {
    const errorCode =
      albumErrorObj instanceof ApiError ? albumErrorObj.errorCode : null;

    const title =
      errorCode === "SHARE_LINK_EXPIRED"
        ? "This gallery link has expired"
        : errorCode === "SHARING_DISABLED"
          ? "Gallery sharing is paused"
          : "Gallery not found";

    const description =
      errorCode === "SHARE_LINK_EXPIRED"
        ? "Please contact your photographer to request a refreshed share link."
        : errorCode === "SHARING_DISABLED"
          ? "The photographer has temporarily disabled public access to this wedding album."
          : "This share link is invalid or the album is no longer available.";

    return (
      <div className="flex min-h-screen flex-col bg-background">
        <header className="border-b border-border/70">
          <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
            <div className="flex items-center gap-2">
              <img
                src="/logo.png"
                alt="Photexa"
                className="h-8 w-8 rounded-lg object-contain"
              />
              <span className="font-serif text-lg font-semibold">Lumière</span>
            </div>
            <AnimatedThemeToggler className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-foreground transition-colors hover:bg-accent hover:text-accent-foreground [&_svg]:h-4 [&_svg]:w-4" />
          </div>
        </header>
        <main className="mx-auto flex w-full max-w-lg flex-1 items-center justify-center px-4 py-16">
          <EmptyState
            icon={Lock}
            title={title}
            description={description}
            className="w-full"
          />
        </main>
      </div>
    );
  }

  return (
    <div className="landing-glow-1 flex min-h-screen flex-col bg-background">
      <CelebrationBoom boomKey={submitBoomKey} />
      <header className="sticky top-0 z-30 border-b border-border/80 bg-background/85 backdrop-blur-md">
        <div className="flex h-16 w-full items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <img
              src="/logo.png"
              alt="Photexa"
              className="h-9 w-auto shrink-0 object-contain sm:h-10"
            />
            <span className="hidden h-5 w-px bg-border sm:inline-block" />
            <span className="truncate font-sans text-base font-bold tracking-tight text-foreground sm:text-lg">
              {sharedAlbum.title}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {photos.length > 0 ? (
              <Button
                size="sm"
                variant="outline"
                className="rounded-full"
                onClick={() => setBookViewOpen(true)}
              >
                <BookOpen className="h-3.5 w-3.5" />
                Book View
              </Button>
            ) : null}
            {photos.length > 1 ? (
              <Button
                size="sm"
                variant="outline"
                className="rounded-full"
                onClick={() => {
                  setSlideshowActive(true);
                  setLightboxIndex(lightboxIndex ?? 0);
                }}
              >
                <Play className="h-3.5 w-3.5" />
                Play Slideshow
              </Button>
            ) : null}
            {allowDownload && photos.length > 0 ? (
              <Button
                size="sm"
                variant="outline"
                className="rounded-full"
                disabled={downloadingBatch}
                onClick={() => void handleBulkDownloadSelected()}
              >
                {downloadingBatch ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Download className="h-3.5 w-3.5" />
                )}
                {selectedForDownload.size > 0
                  ? `Download (${selectedForDownload.size})`
                  : "Download page"}
              </Button>
            ) : null}
            <AnimatedThemeToggler className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-foreground transition-colors hover:bg-accent hover:text-accent-foreground [&_svg]:h-4 [&_svg]:w-4" />
          </div>
        </div>

        {/* Sticky Live Selection Status Bar */}
        <div className="border-t border-border/60 bg-white/75 backdrop-blur-sm dark:bg-zinc-950/70">
          <div className="flex w-full flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6 lg:px-8">
            <div className="flex flex-wrap items-center gap-2.5 text-xs sm:text-sm">
              <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                <Heart className="h-4 w-4 fill-rose-500 text-rose-500" />
                Selected: {selectedCount} /{" "}
                {maxSelectionLimit !== null
                  ? maxSelectionLimit
                  : totalPhotosCount}
              </span>
              {(() => {
                const limit =
                  maxSelectionLimit != null && maxSelectionLimit > 0
                    ? maxSelectionLimit
                    : 0;
                if (limit <= 0) return null;
                const pct = Math.min(
                  100,
                  Math.round((selectedCount / limit) * 100)
                );
                return (
                  <div className="flex items-center gap-2">
                    <div className="h-2 w-24 overflow-hidden rounded-full bg-background/80 sm:w-32">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-rose-400 to-emerald-500 transition-all duration-500 ease-out"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="text-xs font-semibold tabular-nums text-foreground">
                      {pct}%
                    </span>
                  </div>
                );
              })()}
              {maxSelectionLimit !== null ? (
                <Badge variant={limitReached ? "warning" : "secondary"}>
                  {limitReached
                    ? "Selection limit reached"
                    : `Limit: ${maxSelectionLimit}`}
                </Badge>
              ) : (
                <span className="text-xs text-muted-foreground">
                  (Unlimited)
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              {isSelectionSubmitted ? (
                <Badge variant="success" className="px-3 py-1 text-xs">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Selection Submitted
                </Badge>
              ) : allowSelection ? (
                <Button
                  size="sm"
                  className="rounded-full bg-gradient-to-r from-rose-500 to-pink-600 px-4 text-white shadow-sm hover:from-rose-600 hover:to-pink-700"
                  onClick={() => setSubmitModalOpen(true)}
                  disabled={submitSelectionMutation.isPending}
                >
                  <Send className="h-3.5 w-3.5" />
                  Final Submit Selection
                </Button>
              ) : (
                <Badge variant="secondary" className="px-3 py-1 text-xs">
                  <Lock className="h-3.5 w-3.5" />
                  Selection Locked
                </Badge>
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="w-full flex-1 space-y-8 px-4 py-10 sm:px-6 lg:px-8">
        {showThankYouCard ? (
          <div className="flex items-center justify-between gap-4 rounded-2xl border border-emerald-400/60 bg-gradient-to-r from-rose-50 via-emerald-50 to-amber-50 p-5 shadow-sm dark:border-emerald-500/40 dark:from-rose-950/30 dark:via-emerald-950/30 dark:to-amber-950/20">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500 text-white shadow-sm">
                <CheckCircle2 className="h-5 w-5" />
              </span>
              <div>
                <h2 className="font-sans text-base font-bold text-foreground">
                  Thank you! Your selection is submitted 🎉💕
                </h2>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Your {selectedCount} favorite wedding memories have been sent
                  to the studio for album design &amp; retouching.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowThankYouCard(false)}
              aria-label="Dismiss thank you banner"
              className="rounded-lg p-1 text-muted-foreground hover:bg-black/5 hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ) : null}

        {isSelectionLocked ? (
          <div
            role="status"
            className={cn(
              "flex items-start gap-3 rounded-xl border px-4 py-3.5 text-sm",
              isSelectionSubmitted
                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-900 dark:text-emerald-200"
                : "border-amber-500/30 bg-amber-500/10 text-amber-900 dark:text-amber-200"
            )}
          >
            {isSelectionSubmitted ? (
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
            ) : (
              <Lock className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
            )}
            <div>
              <p className="font-medium">
                {isSelectionSubmitted
                  ? "Selection Submitted"
                  : "Selection Submitted / Locked"}
              </p>
              <p className="mt-0.5 text-xs opacity-85">
                {isSelectionSubmitted
                  ? "Your final selection has been locked and sent to the photographer. Heart buttons and comment editing are disabled unless reopened."
                  : "Client photo selection and comment editing are currently disabled for this gallery."}
              </p>
            </div>
          </div>
        ) : null}

        {selectionAlert ? (
          <div
            role="alert"
            className="flex items-start justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{selectionAlert}</span>
            </div>
            <button
              type="button"
              onClick={() => setSelectionAlert(null)}
              aria-label="Dismiss alert"
              className="rounded p-0.5 hover:bg-destructive/15"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ) : null}

        {/* Editorial Hero Header with Optional Couple Story */}
        {(() => {
          const story = getAlbumStory(sharedAlbum.id);
          return (
            <section className="space-y-3 text-center">
              <p className="text-xs font-medium uppercase tracking-[0.22em] text-muted-foreground">
                {story.weddingDate
                  ? `Wedding Collection • ${story.weddingDate}`
                  : "Wedding Collection"}
              </p>
              <h1 className="font-sans text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                {sharedAlbum.title}
              </h1>
              {story.romanticNote ? (
                <p className="mx-auto max-w-xl text-sm italic text-rose-700 dark:text-rose-300">
                  “{story.romanticNote}”
                </p>
              ) : null}
              <div className="flex flex-wrap items-center justify-center gap-3 pt-1 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1">
                  <Images className="h-3.5 w-3.5" />
                  {totalPhotosCount} {totalPhotosCount === 1 ? "photo" : "photos"}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Eye className="h-3.5 w-3.5" />
                  {sharedAlbum.viewCount ?? 0} views
                </span>
                {sharedAlbum.expiresAt ? (
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" />
                    Available until {formatDate(sharedAlbum.expiresAt)}
                  </span>
                ) : null}
              </div>
              {!isSelectionLocked ? (
                <div className="pt-1">
                  <Badge variant="secondary" className="font-normal">
                    <Heart className="h-3 w-3 text-rose-500" />
                    Tap the heart on any photo or open it to leave retouching notes
                  </Badge>
                </div>
              ) : null}
            </section>
          );
        })()}

        {/* Filter Bar */}
        <div className="flex flex-wrap items-center justify-center gap-2">
          {GUEST_FILTERS.map((tab) => {
            const active = statusFilter === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                onClick={() => {
                  setStatusFilter(tab.value);
                  setSelectedForDownload(new Set());
                  void refetchSharedAlbum();
                }}
                className={cn(
                  "rounded-full px-4 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                  active
                    ? "bg-primary text-primary-foreground"
                    : "bg-secondary text-muted-foreground hover:bg-accent hover:text-foreground"
                )}
              >
                {tab.label}
              </button>
            );
          })}

          {selectedForDownload.size === 2 ? (
            <Button
              size="sm"
              onClick={() => setCompareOpen(true)}
              className="rounded-full"
            >
              <Columns2 className="h-3.5 w-3.5" />
              Compare (2)
            </Button>
          ) : null}
        </div>

        {/* Gallery */}
        {photosLoading ? (
          <PhotoGridSkeleton count={12} />
        ) : photos.length === 0 ? (
          <EmptyState
            icon={Images}
            title="No photos to display"
            description={
              statusFilter === "ALL"
                ? "The photographer hasn't published photos to this gallery yet."
                : "No photos match this selection filter yet."
            }
            action={
              statusFilter !== "ALL" ? (
                <Button
                  variant="outline"
                  onClick={() => {
                    setStatusFilter("ALL");
                  }}
                >
                  View all photos
                </Button>
              ) : undefined
            }
          />
        ) : (
          <div className={cn(photosFetching && "opacity-75 transition-opacity")}>
            <PhotoMasonryGrid
              photos={photos}
              mode="guest"
              selectedIds={selectedForDownload}
              onToggleSelect={handleToggleDownloadSelect}
              onOpenLightbox={(idx) => setLightboxIndex(idx)}
              allowSelection={allowSelection || isSelectionSubmitted}
              selectionDisabled={isSelectionLocked}
              allowDownload={allowDownload}
              onQuickStatusChange={handleQuickToggle}
            />
          </div>
        )}

        {/* Infinite Scroll Trigger & Photo Progress */}
        {photos.length > 0 ? (
          <div className="flex flex-col items-center gap-3 pt-4">
            <div ref={loadMoreRef} className="h-2 w-full" aria-hidden="true" />
            <p className="text-xs text-muted-foreground">
              Showing {photos.length} of {totalElements} photos
            </p>
            {hasNextPage ? (
              <Button
                size="sm"
                variant="outline"
                disabled={isFetchingNextPage}
                onClick={() => void fetchNextPage()}
              >
                {isFetchingNextPage ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Loading more photos...
                  </>
                ) : (
                  "Load more photos"
                )}
              </Button>
            ) : null}
          </div>
        ) : null}
      </main>

      {/* Studio Branding & "Book Us" Footer anchored at bottom */}
      {(() => {
        const story = getAlbumStory(sharedAlbum.id);
        const cleanWa = story.studioWhatsapp.replace(/[^\d]/g, "");
        const waHref = cleanWa
          ? `https://wa.me/${cleanWa}?text=${encodeURIComponent(
            `Hi ${story.studioName}! I saw the "${sharedAlbum.title}" wedding gallery and would love to inquire about wedding photography.`
          )}`
          : null;
        const igHandle = story.studioInstagram.replace(/^@/, "").trim();
        const igHref = igHandle
          ? story.studioInstagram.startsWith("http")
            ? story.studioInstagram
            : `https://instagram.com/${igHandle}`
          : null;

        return (
          <footer className="mt-auto border-t border-border/80 bg-card/85 px-6 py-5 text-center backdrop-blur-xs">
            <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">
              Captured with ❤️ by
            </p>
            <p className="mt-1 font-sans text-lg font-bold text-foreground">
              {story.studioName || "Lumière Studio"}
            </p>
            {waHref || igHref ? (
              <div className="mt-3 flex flex-wrap items-center justify-center gap-2.5">
                {waHref ? (
                  <Button
                    size="sm"
                    asChild
                    className="rounded-full bg-emerald-600 text-white hover:bg-emerald-700"
                  >
                    <a
                      href={waHref}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      Book on WhatsApp
                    </a>
                  </Button>
                ) : null}
                {igHref ? (
                  <Button
                    size="sm"
                    variant="outline"
                    asChild
                    className="rounded-full"
                  >
                    <a
                      href={igHref}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <Instagram className="h-3.5 w-3.5 text-rose-500" />
                      {story.studioInstagram.startsWith("http")
                        ? "Instagram"
                        : `@${igHandle}`}
                    </a>
                  </Button>
                ) : null}
              </div>
            ) : null}
          </footer>
        );
      })()}

      <AlbumBookViewDialog
        albumTitle={sharedAlbum.title}
        photos={photos}
        open={bookViewOpen}
        onOpenChange={setBookViewOpen}
        allowSelection={allowSelection}
        selectionLocked={isSelectionLocked}
        onToggleSelectPhoto={handleQuickToggle}
      />

      <LightboxModal
        photos={photos}
        activeIndex={lightboxIndex}
        onClose={() => {
          setLightboxIndex(null);
          setSlideshowActive(false);
        }}
        onIndexChange={setLightboxIndex}
        mode="guest"
        allowSelection={allowSelection}
        selectionLocked={isSelectionLocked}
        allowDownload={allowDownload}
        autoPlaySlideshow={slideshowActive}
        isUpdatingStatus={selectionMutation.isPending}
        onUpdateStatus={handleSelectionUpdate}
      />

      <ComparePhotosDialog
        photos={photos.filter((p) => selectedForDownload.has(p.id))}
        open={compareOpen}
        onOpenChange={setCompareOpen}
        allowSelection={allowSelection}
        selectionLocked={isSelectionLocked}
        onToggleSelectPhoto={handleQuickToggle}
      />

      <Dialog open={submitModalOpen} onOpenChange={setSubmitModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-serif text-xl font-medium">
              Final Submit Selection
            </DialogTitle>
            <DialogDescription>
              Once submitted, you cannot change your selection unless the
              photographer reopens it.
            </DialogDescription>
          </DialogHeader>

          <div className="rounded-xl border border-border bg-secondary/40 px-4 py-3 text-sm">
            <p className="font-medium text-foreground">
              Selected photos: {selectedCount}
              {maxSelectionLimit !== null ? ` / ${maxSelectionLimit}` : ""}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Please make sure you have reviewed all your favorites and retouching
              comments before submitting.
            </p>
          </div>

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setSubmitModalOpen(false)}
              disabled={submitSelectionMutation.isPending}
            >
              Keep editing
            </Button>
            <Button
              type="button"
              onClick={() => void handleConfirmSubmitSelection()}
              disabled={submitSelectionMutation.isPending}
            >
              {submitSelectionMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Submitting...
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  Confirm & Submit
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
