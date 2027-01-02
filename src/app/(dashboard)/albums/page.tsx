"use client";

import {
  Check,
  CheckCircle2,
  Clock,
  FolderHeart,
  ImagePlus,
  Loader2,
  Plus,
  Search,
  Sparkles,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { AlbumCard } from "@/components/albums/AlbumCard";
import { CreateAlbumDialog } from "@/components/albums/CreateAlbumDialog";
import { ShareLinkDialog } from "@/components/albums/ShareLinkDialog";
import { CelebrationBoom } from "@/components/common/CelebrationBoom";
import { EmptyState } from "@/components/common/EmptyState";
import { AlbumsGridSkeleton } from "@/components/common/PageSkeleton";
import { PhotographySideDecor } from "@/components/common/PhotographySideDecor";
import { Button } from "@/components/ui/button";
import { HoldButton } from "@/components/ui/hold-button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useAlbums, useDeleteAlbum } from "@/hooks/useAlbums";
import { useAlbumPhotos } from "@/hooks/usePhotos";
import { getAlbumCover, setAlbumCover } from "@/lib/album-cover";
import { getErrorMessage } from "@/lib/api-client";
import {
  ALBUM_ACCEPTED_EVENT,
  isAlbumSubmissionAccepted,
} from "@/lib/credit-wallet";
import { generateWebPThumbnail } from "@/lib/image-processor";
import type { AlbumResponseDTO } from "@/types/album.types";

export default function AlbumsPage() {
  const { data: albums, isLoading, isError, error, refetch } = useAlbums();
  const deleteAlbumMutation = useDeleteAlbum();

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "PENDING" | "COMPLETE">("ALL");
  const [createOpen, setCreateOpen] = useState(false);
  const [editingAlbum, setEditingAlbum] = useState<AlbumResponseDTO | null>(
    null
  );
  const [sharingAlbum, setSharingAlbum] = useState<AlbumResponseDTO | null>(
    null
  );
  const [deletingAlbum, setDeletingAlbum] = useState<AlbumResponseDTO | null>(
    null
  );
  const [coverAlbum, setCoverAlbum] = useState<AlbumResponseDTO | null>(null);
  const coverFileInputRef = useRef<HTMLInputElement>(null);
  const [boomKey, setBoomKey] = useState(0);
  const [acceptedTick, setAcceptedTick] = useState(0);
  const boomTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const onAccepted = () => setAcceptedTick((t) => t + 1);
    window.addEventListener(ALBUM_ACCEPTED_EVENT, onAccepted);
    return () => window.removeEventListener(ALBUM_ACCEPTED_EVENT, onAccepted);
  }, []);

  const { data: coverPhotosPage, isLoading: coverPhotosLoading } = useAlbumPhotos(
    coverAlbum?.id ?? "",
    0,
    50
  );
  const coverPhotos = coverPhotosPage?.content ?? [];
  const activeCoverUrl = coverAlbum ? getAlbumCover(coverAlbum.id) : null;

  useEffect(() => {
    const handleBoom = () => {
      if (boomTimerRef.current !== null) {
        window.clearTimeout(boomTimerRef.current);
      }
      setBoomKey((prev) => prev + 1);
      boomTimerRef.current = window.setTimeout(() => {
        setBoomKey(0);
      }, 3400);
    };
    window.addEventListener("album-created-boom", handleBoom);
    return () => {
      window.removeEventListener("album-created-boom", handleBoom);
      if (boomTimerRef.current !== null) {
        window.clearTimeout(boomTimerRef.current);
      }
    };
  }, []);

  const handleUploadCustomCover = async (file: File) => {
    if (!coverAlbum) return;
    try {
      const processed = await generateWebPThumbnail(file);
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = String(reader.result);
        setAlbumCover(coverAlbum.id, dataUrl);
        toast.success(`Cover updated for "${coverAlbum.title}"! ✨`);
        setCoverAlbum(null);
      };
      reader.readAsDataURL(processed.blob);
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not process cover photo"));
    }
  };

  const albumStats = useMemo(() => {
    void acceptedTick;
    const list = albums ?? [];
    const total = list.length;
    const complete = list.filter((album) =>
      isAlbumSubmissionAccepted(album.id)
    ).length;
    const pending = total - complete;
    return { total, pending, complete };
  }, [acceptedTick, albums]);

  const filteredAlbums = useMemo(() => {
    void acceptedTick;
    const list = albums ?? [];
    const term = searchQuery.trim().toLowerCase();
    return list.filter((album) => {
      const isComplete = isAlbumSubmissionAccepted(album.id);
      if (statusFilter === "PENDING" && isComplete) return false;
      if (statusFilter === "COMPLETE" && !isComplete) return false;
      if (!term) return true;
      return album.title.toLowerCase().includes(term);
    });
  }, [acceptedTick, albums, searchQuery, statusFilter]);

  const handleConfirmDelete = async () => {
    if (!deletingAlbum) return;
    await deleteAlbumMutation.mutateAsync(deletingAlbum.id);
    setDeletingAlbum(null);
  };

  return (
    <div className="space-y-8">
      <PhotographySideDecor />
      <CelebrationBoom boomKey={boomKey} />
      {/* Stylish Glassmorphic Studio Header */}
      <div className="relative overflow-hidden rounded-3xl border border-rose-200/75 bg-white/85 px-6 py-5 shadow-[0_12px_36px_-14px_rgba(31,20,56,0.14)] backdrop-blur-md sm:px-8 sm:py-6 dark:border-white/10 dark:bg-zinc-950/75">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-rose-400 via-purple-400 to-amber-400"
        />
        <div className="relative flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="space-y-1">
            <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-rose-600 dark:text-rose-400">
              <Sparkles className="h-3.5 w-3.5" />
              Studio Dashboard
            </p>
            <h1 className="font-sans text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              Wedding Albums{" "}
              <span className="inline-block animate-float-gentle" aria-hidden="true">
                💕
              </span>
            </h1>
            <p className="text-sm text-muted-foreground">
              Curate timeless love stories, upload photo batches, and share
              romantic client galleries.
            </p>
          </div>

          <Button
            data-tour="new-album"
            size="lg"
            className="shrink-0 rounded-full px-6 shadow-md transition-transform hover:-translate-y-0.5"
            onClick={() => {
              setEditingAlbum(null);
              setCreateOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            New album
          </Button>
        </div>
      </div>

      {/* 3-part Album Summary & Filter Bar */}
      <div
        data-tour="album-stats"
        className="grid grid-cols-1 gap-4 sm:grid-cols-3"
      >
        <button
          type="button"
          onClick={() => setStatusFilter("ALL")}
          className={`group relative flex items-center justify-between overflow-hidden rounded-2xl border p-5 text-left transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-lg active:scale-[0.98] ${statusFilter === "ALL"
            ? "border-rose-400 bg-rose-50/95 shadow-md ring-2 ring-rose-300/70 dark:border-rose-500/60 dark:bg-rose-950/30"
            : "border-rose-200/80 bg-rose-50/60 hover:border-rose-300 dark:border-rose-900/40 dark:bg-rose-950/15"
            }`}
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/45 to-transparent transition-transform duration-700 ease-out group-hover:translate-x-full dark:via-white/10"
          />
          <div className="relative">
            <p className="text-base font-semibold uppercase tracking-wider text-rose-700 sm:text-lg dark:text-rose-300">
              Total Album
            </p>
            <p className="mt-1 origin-left font-sans text-2xl font-medium tracking-tight text-rose-950 transition-transform duration-300 group-hover:scale-105 dark:text-rose-100">
              {albumStats.total}
            </p>
          </div>
          <span className="relative flex h-11 w-11 items-center justify-center rounded-xl bg-rose-100 text-rose-600 transition-transform duration-300 ease-out group-hover:scale-110 group-hover:rotate-6 dark:bg-rose-900/50 dark:text-rose-300">
            <FolderHeart className="h-5 w-5" />
          </span>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter("PENDING")}
          className={`group relative flex items-center justify-between overflow-hidden rounded-2xl border p-5 text-left transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-lg active:scale-[0.98] ${statusFilter === "PENDING"
            ? "border-amber-400 bg-amber-50/95 shadow-md ring-2 ring-amber-300/70 dark:border-amber-500/60 dark:bg-amber-950/30"
            : "border-amber-200/80 bg-amber-50/60 hover:border-amber-300 dark:border-amber-900/40 dark:bg-amber-950/15"
            }`}
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/45 to-transparent transition-transform duration-700 ease-out group-hover:translate-x-full dark:via-white/10"
          />
          <div className="relative">
            <p className="text-base font-semibold uppercase tracking-wider text-amber-700 sm:text-lg dark:text-amber-300">
              Pending Album
            </p>
            <p className="mt-1 origin-left font-sans text-2xl font-medium tracking-tight text-amber-950 transition-transform duration-300 group-hover:scale-105 dark:text-amber-100">
              {albumStats.pending}
            </p>
          </div>
          <span className="relative flex h-11 w-11 items-center justify-center rounded-xl bg-amber-100 text-amber-600 transition-transform duration-300 ease-out group-hover:scale-110 group-hover:rotate-6 dark:bg-amber-900/50 dark:text-amber-300">
            <Clock className="h-5 w-5" />
          </span>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter("COMPLETE")}
          className={`group relative flex items-center justify-between overflow-hidden rounded-2xl border p-5 text-left transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-lg active:scale-[0.98] ${statusFilter === "COMPLETE"
            ? "border-emerald-400 bg-emerald-50/95 shadow-md ring-2 ring-emerald-300/70 dark:border-emerald-500/60 dark:bg-emerald-950/30"
            : "border-emerald-200/80 bg-emerald-50/60 hover:border-emerald-300 dark:border-emerald-900/40 dark:bg-emerald-950/15"
            }`}
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/45 to-transparent transition-transform duration-700 ease-out group-hover:translate-x-full dark:via-white/10"
          />
          <div className="relative">
            <p className="text-base font-semibold uppercase tracking-wider text-emerald-700 sm:text-lg dark:text-emerald-300">
              Complete Album
            </p>
            <p className="mt-1 origin-left font-sans text-2xl font-medium tracking-tight text-emerald-950 transition-transform duration-300 group-hover:scale-105 dark:text-emerald-100">
              {albumStats.complete}
            </p>
          </div>
          <span className="relative flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600 transition-transform duration-300 ease-out group-hover:scale-110 group-hover:rotate-6 dark:bg-emerald-900/50 dark:text-emerald-300">
            <CheckCircle2 className="h-5 w-5" />
          </span>
        </button>
      </div>

      {albums && albums.length > 0 ? (
        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-border/70 bg-white/80 p-3 shadow-xs backdrop-blur-sm sm:flex-row sm:items-center dark:border-white/10 dark:bg-zinc-950/65">
          <div className="relative w-full max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Search albums..."
              className="rounded-xl border-border/80 bg-background/90 pl-9"
              aria-label="Search albums"
            />
          </div>
          <p className="px-1 text-xs font-medium text-muted-foreground tabular-nums">
            Showing{" "}
            <span className="font-semibold text-foreground">
              {filteredAlbums.length}
            </span>{" "}
            of {albums.length} {albums.length === 1 ? "album" : "albums"}
          </p>
        </div>
      ) : null}

      {isLoading ? (
        <AlbumsGridSkeleton count={6} />
      ) : isError ? (
        <EmptyState
          icon={FolderHeart}
          title="Unable to load albums"
          description={getErrorMessage(error, "Could not fetch your albums.")}
          action={
            <Button variant="outline" onClick={() => void refetch()}>
              Retry
            </Button>
          }
        />
      ) : filteredAlbums.length === 0 ? (
        <EmptyState
          icon={FolderHeart}
          title={
            searchQuery.trim()
              ? "No matching albums"
              : "Create your first wedding album"
          }
          description={
            searchQuery.trim()
              ? `No albums matched "${searchQuery.trim()}". Try a different title.`
              : "Organize shoots by wedding or event, upload hundreds of photos at once, and share private proofing links with couples."
          }
          action={
            searchQuery.trim() ? (
              <Button variant="outline" onClick={() => setSearchQuery("")}>
                Clear search
              </Button>
            ) : (
              <Button
                onClick={() => {
                  setEditingAlbum(null);
                  setCreateOpen(true);
                }}
              >
                <Plus className="h-4 w-4" />
                Create album
              </Button>
            )
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filteredAlbums.map((album) => (
            <AlbumCard
              key={album.id}
              album={album}
              onShare={(target) => setSharingAlbum(target)}
              onRename={(target) => {
                setEditingAlbum(target);
                setCreateOpen(true);
              }}
              onChangeCover={(target) => setCoverAlbum(target)}
              onDelete={(target) => setDeletingAlbum(target)}
            />
          ))}
        </div>
      )}

      <CreateAlbumDialog
        open={createOpen}
        onOpenChange={(open) => {
          setCreateOpen(open);
          if (!open) setEditingAlbum(null);
        }}
        editingAlbum={editingAlbum}
      />

      <ShareLinkDialog
        album={sharingAlbum}
        open={Boolean(sharingAlbum)}
        onOpenChange={(open) => {
          if (!open) setSharingAlbum(null);
        }}
      />

      <Dialog
        open={Boolean(coverAlbum)}
        onOpenChange={(open) => {
          if (!open) setCoverAlbum(null);
        }}
      >
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle className="font-sans text-xl font-bold">
              Change Album Cover
            </DialogTitle>
            <DialogDescription>
              Pick any photo from{" "}
              <span className="font-medium text-foreground">
                {coverAlbum?.title}
              </span>{" "}
              or upload a custom cover image directly.
            </DialogDescription>
          </DialogHeader>

          <input
            ref={coverFileInputRef}
            type="file"
            accept="image/jpeg,image/jpg,image/png,image/webp"
            className="hidden"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) {
                void handleUploadCustomCover(file);
              }
              event.target.value = "";
            }}
          />

          <div className="max-h-[55vh] overflow-y-auto py-1">
            {coverPhotosLoading ? (
              <div className="flex items-center justify-center py-10 text-xs text-muted-foreground">
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Loading album photos...
              </div>
            ) : coverPhotos.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border py-10 text-center">
                <p className="text-sm font-medium text-foreground">
                  No photos uploaded in this album yet
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Upload a cover photo directly from your computer below.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
                {coverPhotos.map((photo) => {
                  if (!photo.thumbnailUrl) return null;
                  const isActive = activeCoverUrl === photo.thumbnailUrl;
                  return (
                    <button
                      key={photo.id}
                      type="button"
                      onClick={() => {
                        if (!coverAlbum || !photo.thumbnailUrl) return;
                        setAlbumCover(coverAlbum.id, photo.thumbnailUrl);
                        toast.success(
                          `Cover updated for "${coverAlbum.title}"! ✨`
                        );
                        setCoverAlbum(null);
                      }}
                      className={`group relative aspect-[4/3] overflow-hidden rounded-xl border transition-all cursor-pointer ${
                        isActive
                          ? "border-rose-500 ring-2 ring-rose-400"
                          : "border-border hover:border-rose-300"
                      }`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={photo.thumbnailUrl}
                        alt={photo.originalFileName}
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                      {isActive ? (
                        <span className="absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-rose-500 text-white shadow-xs">
                          <Check className="h-3 w-3" />
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => coverFileInputRef.current?.click()}
            >
              <ImagePlus className="h-4 w-4" />
              Upload Cover from PC
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() => setCoverAlbum(null)}
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(deletingAlbum)}
        onOpenChange={(open) => {
          if (!open) setDeletingAlbum(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-serif text-xl font-medium">
              Delete album?
            </DialogTitle>
            <DialogDescription>
              This will remove{" "}
              <span className="font-medium text-foreground">
                {deletingAlbum?.title}
              </span>{" "}
              and disable any active guest share links.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="pt-2">
            <Button
              variant="outline"
              onClick={() => setDeletingAlbum(null)}
              disabled={deleteAlbumMutation.isPending}
            >
              Cancel
            </Button>
            <HoldButton
              variant="destructive"
              holdingLabel="Keep holding..."
              completeLabel="Deleted"
              onHoldComplete={() => void handleConfirmDelete()}
              disabled={deleteAlbumMutation.isPending}
            >
              {deleteAlbumMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Deleting...
                </>
              ) : (
                "Hold to delete"
              )}
            </HoldButton>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
