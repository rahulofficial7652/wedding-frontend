"use client";

import {
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  Eye,
  Globe,
  Heart,
  Image as ImageIcon,
  Lock,
  MoreHorizontal,
  Pencil,
  Share2,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAlbumPhotos } from "@/hooks/usePhotos";
import {
  ALBUM_COVER_UPDATED_EVENT,
  getAlbumCover,
} from "@/lib/album-cover";
import {
  ALBUM_ACCEPTED_EVENT,
  acceptAlbumSubmission,
  isAlbumSubmissionAccepted,
} from "@/lib/credit-wallet";
import { formatDate } from "@/lib/utils";
import type { AlbumResponseDTO } from "@/types/album.types";

interface AlbumCardProps {
  album: AlbumResponseDTO;
  onShare: (album: AlbumResponseDTO) => void;
  onRename: (album: AlbumResponseDTO) => void;
  onChangeCover: (album: AlbumResponseDTO) => void;
  onDelete: (album: AlbumResponseDTO) => void;
}

export function AlbumCard({
  album,
  onShare,
  onRename,
  onChangeCover,
  onDelete,
}: AlbumCardProps) {
  const [customCoverUrl, setCustomCoverUrl] = useState<string | null>(null);
  const [accepted, setAccepted] = useState(false);

  const hasKnownCover = Boolean(customCoverUrl ?? album.coverThumbnailUrl);
  const hasKnownCount = album.totalPhotos != null;
  const shouldFetchPreview =
    album.totalPhotos !== 0 && (!hasKnownCover || !hasKnownCount);

  // Fallback preview fetch only when backend DTO doesn't yet include coverThumbnailUrl / totalPhotos
  const { data: previewPage } = useAlbumPhotos(
    album.id,
    0,
    1,
    undefined,
    shouldFetchPreview
  );
  const coverPhoto = previewPage?.content[0];

  useEffect(() => {
    setAccepted(isAlbumSubmissionAccepted(album.id));
    const handleAccepted = () =>
      setAccepted(isAlbumSubmissionAccepted(album.id));
    window.addEventListener(ALBUM_ACCEPTED_EVENT, handleAccepted);
    return () =>
      window.removeEventListener(ALBUM_ACCEPTED_EVENT, handleAccepted);
  }, [album.id]);

  useEffect(() => {
    setCustomCoverUrl(getAlbumCover(album.id));
    const handleCoverUpdate = (event: Event) => {
      const custom = event as CustomEvent<{ albumId?: string }>;
      if (!custom.detail?.albumId || custom.detail.albumId === album.id) {
        setCustomCoverUrl(getAlbumCover(album.id));
      }
    };
    window.addEventListener(ALBUM_COVER_UPDATED_EVENT, handleCoverUpdate);
    return () =>
      window.removeEventListener(ALBUM_COVER_UPDATED_EVENT, handleCoverUpdate);
  }, [album.id]);

  const effectiveCoverUrl =
    customCoverUrl ?? album.coverThumbnailUrl ?? coverPhoto?.thumbnailUrl ?? null;
  const totalPhotos = album.totalPhotos ?? previewPage?.totalElements;
  const selectedCount = album.selectedCount ?? 0;
  // Progress bar tracks ONLY the admin-configured selection limit (e.g., 200 out of 500 uploaded)
  const selectionLimit =
    album.maxSelectionLimit != null && album.maxSelectionLimit > 0
      ? album.maxSelectionLimit
      : 0;
  const progressPercent =
    selectionLimit > 0
      ? Math.min(100, Math.round((selectedCount / selectionLimit) * 100))
      : 0;

  return (
    <article
      className="group relative flex flex-col overflow-hidden rounded-2xl border border-border/90 bg-card shadow-xs transition-all duration-300 ease-out animate-fade-up hover:-translate-y-1.5 hover:border-rose-300/80 hover:shadow-[0_18px_38px_-12px_rgba(184,111,125,0.32)] active:scale-[0.98] dark:hover:border-rose-400/40"
    >
      <Link
        href={`/albums/${album.id}`}
        className="relative block aspect-[16/10] w-full overflow-hidden bg-muted"
      >
        {effectiveCoverUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={effectiveCoverUrl}
            alt={album.title}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.06]"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-rose-100/75 via-secondary to-muted text-muted-foreground transition-colors duration-300 group-hover:from-rose-200/75 group-hover:via-secondary">
            <ImageIcon className="h-7 w-7 opacity-50 transition-transform duration-300 group-hover:scale-110 group-hover:text-rose-500 group-hover:opacity-85" />
            <span className="text-xs font-medium tracking-wide opacity-70">
              No photos yet
            </span>
          </div>
        )}

        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
        <span className="pointer-events-none absolute bottom-3 right-3 inline-flex translate-y-2 items-center gap-1 rounded-full bg-white/90 px-3 py-1 text-xs font-medium text-stone-900 opacity-0 shadow-sm backdrop-blur-xs transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
          Open album
          <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </span>
      </Link>

      <div className="flex flex-1 flex-col justify-between p-5">
        <div className="flex items-start justify-between gap-3">
          <Link href={`/albums/${album.id}`} className="min-w-0 flex-1">
            <h3 className="truncate font-sans text-lg font-medium tracking-tight text-foreground transition-colors duration-200 group-hover:text-rose-900 dark:group-hover:text-rose-200">
              {album.title}
            </h3>
          </Link>

          {/* Right side: Badges + Action Menu */}
          <div className="flex shrink-0 items-center gap-1.5">
            {album.shareEnabled ? (
              <Badge variant="success">
                <Globe className="h-3 w-3" />
                Shared
              </Badge>
            ) : (
              <Badge variant="secondary">
                <Lock className="h-3 w-3" />
                Private
              </Badge>
            )}
            {album.selectionSubmitted ? (
              accepted ? (
                <Badge className="bg-emerald-600 text-white hover:bg-emerald-600">
                  <CheckCircle2 className="h-3 w-3" />
                  Accepted
                </Badge>
              ) : (
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    const { deducted, remaining } = acceptAlbumSubmission(
                      album.id,
                      selectedCount
                    );
                    setAccepted(true);
                    toast.success(
                      deducted > 0
                        ? `Selection accepted! ${deducted} credits used (Balance: ${remaining})`
                        : "Selection accepted! Marked as Complete."
                    );
                  }}
                  className="h-6 rounded-full bg-amber-500 px-2.5 text-[11px] font-semibold text-white hover:bg-emerald-600"
                >
                  <CheckCircle2 className="h-3 w-3" />
                  Accept
                </Button>
              )
            ) : null}

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Actions for ${album.title}`}
                  className="-mr-1.5 h-8 w-8 shrink-0 text-muted-foreground"
                >
                  <MoreHorizontal className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => onShare(album)}>
                  <Share2 className="h-4 w-4" />
                  Share
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => onRename(album)}>
                  <Pencil className="h-4 w-4" />
                  Rename album
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => onChangeCover(album)}>
                  <ImageIcon className="h-4 w-4" />
                  Change cover
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={() => onDelete(album)}
                  className="text-destructive focus:text-destructive"
                >
                  <Trash2 className="h-4 w-4" />
                  Delete album
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {/* Selection Progress Bar (based strictly on admin's maxSelectionLimit) */}
        {selectionLimit > 0 ? (
          <div className="mt-4 space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-medium text-muted-foreground">
              <span>
                {selectedCount} / {selectionLimit} Selected
              </span>
              <span className="tabular-nums text-foreground">
                {progressPercent}%
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-secondary">
              <div
                className="h-full rounded-full bg-gradient-to-r from-rose-400 to-emerald-500 transition-all duration-500 ease-out"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        ) : null}

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-3 text-xs text-muted-foreground">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <Heart className="h-3.5 w-3.5 text-rose-500 transition-transform duration-300 group-hover:scale-125" />
              {totalPhotos !== undefined
                ? `${selectedCount} / ${totalPhotos}`
                : `${selectedCount} / —`}
              {album.maxSelectionLimit != null
                ? ` (Max ${album.maxSelectionLimit})`
                : ""}
            </span>
            <span className="inline-flex items-center gap-1">
              <Eye className="h-3.5 w-3.5" />
              {album.viewCount ?? 0}
            </span>
          </div>
          <span className="inline-flex items-center gap-1">
            <Calendar className="h-3.5 w-3.5" />
            {formatDate(album.createdAt)}
          </span>
        </div>
      </div>

    </article>
  );
}
