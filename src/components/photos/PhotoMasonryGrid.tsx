"use client";

import { motion } from "framer-motion";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  Heart,
  MessageSquare,
  Trash2,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { cn, triggerFileDownload } from "@/lib/utils";
import type {
  ClientPhotoResponseDTO,
  SelectionState,
} from "@/types/photo.types";

interface PhotoMasonryGridProps {
  photos: ClientPhotoResponseDTO[];
  mode: "photographer" | "guest";
  selectedIds?: Set<string>;
  onToggleSelect?: (photoId: string) => void;
  onOpenLightbox: (index: number) => void;
  onQuickStatusChange?: (photo: ClientPhotoResponseDTO, next: SelectionState) => void;
  onDeletePhoto?: (photo: ClientPhotoResponseDTO) => void;
  allowSelection?: boolean;
  selectionDisabled?: boolean;
  allowDownload?: boolean;
  getPhotoFolder?: (photo: ClientPhotoResponseDTO) => string | null;
}

const SELECTION_BADGE: Record<
  SelectionState,
  { label: string; variant: "secondary" | "success" | "warning" | "destructive" }
> = {
  PENDING: { label: "Non Selected", variant: "secondary" },
  SELECT: { label: "Selected", variant: "warning" },
  APPROVED: { label: "Approved", variant: "success" },
  REJECTED: { label: "Non Selected", variant: "secondary" },
};

export function PhotoMasonryGrid({
  photos,
  mode,
  selectedIds,
  onToggleSelect,
  onOpenLightbox,
  onQuickStatusChange,
  onDeletePhoto,
  allowSelection = true,
  selectionDisabled = false,
  allowDownload = true,
  getPhotoFolder,
}: PhotoMasonryGridProps) {
  const [mobileIndex, setMobileIndex] = useState(0);
  const touchStartXRef = useRef<number | null>(null);

  useEffect(() => {
    setMobileIndex((prev) =>
      photos.length === 0 ? 0 : Math.min(prev, photos.length - 1)
    );
  }, [photos.length]);

  const activeMobilePhoto =
    mode === "guest" && photos.length > 0
      ? photos[mobileIndex] ?? photos[0]
      : null;
  const isMobileChecked = activeMobilePhoto
    ? (selectedIds?.has(activeMobilePhoto.id) ?? false)
    : false;
  const isMobileFavorited = activeMobilePhoto
    ? activeMobilePhoto.selectionState === "SELECT" ||
      activeMobilePhoto.selectionState === "APPROVED"
    : false;

  return (
    <>
      {/* Mobile 1-by-1 Finger Swipeable Card View (Guest Mode) */}
      {mode === "guest" && activeMobilePhoto ? (
        <div className="space-y-3 sm:hidden">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span className="font-medium text-foreground tabular-nums">
              {mobileIndex + 1} / {photos.length}
            </span>
            <span>Swipe left or right ← →</span>
          </div>

          <div
            onTouchStart={(event) => {
              touchStartXRef.current = event.touches[0]?.clientX ?? null;
            }}
            onTouchEnd={(event) => {
              const startX = touchStartXRef.current;
              const endX = event.changedTouches[0]?.clientX ?? null;
              touchStartXRef.current = null;
              if (startX === null || endX === null || photos.length <= 1) return;
              const delta = endX - startX;
              if (delta < -45) {
                setMobileIndex((prev) => (prev + 1) % photos.length);
              } else if (delta > 45) {
                setMobileIndex(
                  (prev) => (prev - 1 + photos.length) % photos.length
                );
              }
            }}
            className="relative overflow-hidden rounded-2xl border border-border bg-zinc-950 shadow-md touch-pan-y"
          >
            <button
              type="button"
              onClick={() => onOpenLightbox(mobileIndex)}
              className="flex h-[62vh] w-full items-center justify-center focus-visible:outline-none"
            >
              {activeMobilePhoto.thumbnailUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={activeMobilePhoto.thumbnailUrl}
                  alt={activeMobilePhoto.originalFileName}
                  className="h-full w-full object-contain select-none"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-xs text-white/60">
                  Preview unavailable
                </div>
              )}
            </button>

            {onToggleSelect ? (
              <div className="absolute left-3 top-3 z-10">
                <Checkbox
                  checked={isMobileChecked}
                  onCheckedChange={() => onToggleSelect(activeMobilePhoto.id)}
                  aria-label={`Select ${activeMobilePhoto.originalFileName}`}
                  className="h-5 w-5 border-white/80 bg-black/45 data-[state=checked]:border-white data-[state=checked]:bg-white data-[state=checked]:text-black"
                />
              </div>
            ) : null}

            {allowDownload && activeMobilePhoto.thumbnailUrl ? (
              <Button
                type="button"
                size="icon"
                variant="ghost"
                title="Download photo"
                onClick={() => {
                  if (activeMobilePhoto.thumbnailUrl) {
                    void triggerFileDownload(
                      activeMobilePhoto.thumbnailUrl,
                      activeMobilePhoto.originalFileName
                    );
                  }
                }}
                className="absolute bottom-3 left-3 z-10 h-9 w-9 rounded-full bg-black/60 text-white hover:bg-black/80"
              >
                <Download className="h-4 w-4" />
              </Button>
            ) : null}

            {allowSelection && onQuickStatusChange ? (
              <Button
                type="button"
                size="icon"
                variant="ghost"
                disabled={selectionDisabled}
                title={
                  selectionDisabled
                    ? "Selection is locked"
                    : isMobileFavorited
                      ? "Remove selection"
                      : "Select photo"
                }
                onClick={() => {
                  if (selectionDisabled) return;
                  onQuickStatusChange(
                    activeMobilePhoto,
                    isMobileFavorited ? "PENDING" : "SELECT"
                  );
                }}
                className={cn(
                  "absolute bottom-3 right-3 z-10 h-11 w-11 rounded-full shadow-lg",
                  isMobileFavorited
                    ? "bg-rose-500 text-white hover:bg-rose-600"
                    : "bg-black/65 text-white hover:bg-black/85"
                )}
              >
                <Heart
                  className={cn(
                    "h-5 w-5",
                    isMobileFavorited && "fill-current"
                  )}
                />
              </Button>
            ) : null}
          </div>

          {photos.length > 1 ? (
            <div className="flex items-center justify-between gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() =>
                  setMobileIndex(
                    (prev) => (prev - 1 + photos.length) % photos.length
                  )
                }
              >
                <ChevronLeft className="h-4 w-4" />
                Back
              </Button>
              <span className="truncate text-xs text-muted-foreground">
                {activeMobilePhoto.originalFileName}
              </span>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() =>
                  setMobileIndex((prev) => (prev + 1) % photos.length)
                }
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          ) : null}
        </div>
      ) : null}

      {/* Full Grid (Always on desktop/tablet, and photographer mode on mobile) */}
      <div
        className={cn(
          "columns-1 gap-4 sm:columns-2 md:columns-3 lg:columns-4 xl:columns-5",
          mode === "guest" && "hidden sm:block"
        )}
      >
      {photos.map((photo, index) => {
        const isChecked = selectedIds?.has(photo.id) ?? false;
        const isFavorited =
          photo.selectionState === "SELECT" ||
          photo.selectionState === "APPROVED";
        const badge = SELECTION_BADGE[photo.selectionState];
        const folderName = getPhotoFolder ? getPhotoFolder(photo) : null;
        const aspectRatio =
          photo.width && photo.height
            ? `${photo.width} / ${photo.height}`
            : undefined;

        return (
          <motion.figure
            key={photo.id}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, delay: Math.min(index * 0.015, 0.2) }}
            className={cn(
              "group relative mb-4 break-inside-avoid overflow-hidden rounded-xl border bg-muted transition-all duration-200",
              isChecked
                ? "border-primary ring-2 ring-primary/30"
                : "border-border hover:border-foreground/25"
            )}
          >
            <button
              type="button"
              onClick={() => onOpenLightbox(index)}
              className="block w-full cursor-zoom-in text-left focus-visible:outline-none"
              style={aspectRatio ? { aspectRatio } : undefined}
            >
              {photo.thumbnailUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={photo.thumbnailUrl}
                  alt={photo.originalFileName}
                  loading="lazy"
                  decoding="async"
                  className="h-auto w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.02]"
                />
              ) : (
                <div className="flex aspect-[4/3] w-full items-center justify-center bg-secondary text-xs text-muted-foreground">
                  Preview unavailable
                </div>
              )}
            </button>

            {/* Subtle gradient overlay on hover */}
            <div className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-black/45 to-transparent opacity-0 transition-opacity duration-200 group-hover:opacity-100" />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/55 to-transparent opacity-0 transition-opacity duration-200 group-hover:opacity-100" />

            {/* Top-left selection checkbox (photographer batch select or guest bulk download) */}
            {onToggleSelect ? (
              <div
                className={cn(
                  "absolute left-2.5 top-2.5 z-10 transition-opacity duration-150",
                  isChecked
                    ? "opacity-100"
                    : "opacity-0 group-hover:opacity-100 focus-within:opacity-100"
                )}
              >
                <Checkbox
                  checked={isChecked}
                  onCheckedChange={() => onToggleSelect(photo.id)}
                  aria-label={`Select ${photo.originalFileName}`}
                  className="h-5 w-5 border-white/80 bg-black/40 data-[state=checked]:border-white data-[state=checked]:bg-white data-[state=checked]:text-black"
                />
              </div>
            ) : null}

            {/* Top-right status & folder badges */}
            {photo.selectionState === "SELECT" ||
            photo.selectionState === "APPROVED" ||
            folderName ? (
              <div className="absolute right-2.5 top-2.5 z-10 flex flex-wrap items-center justify-end gap-1">
                {folderName ? (
                  <Badge
                    variant="outline"
                    className="bg-background/90 text-[10px] backdrop-blur-sm"
                  >
                    {folderName}
                  </Badge>
                ) : null}
                {photo.selectionState === "SELECT" ||
                photo.selectionState === "APPROVED" ? (
                  <Badge
                    variant={badge.variant}
                    className="bg-background/90 backdrop-blur-sm"
                  >
                    {photo.selectionState === "APPROVED" ? (
                      <Check className="h-3 w-3" />
                    ) : (
                      <Heart className="h-3 w-3 fill-current" />
                    )}
                    {badge.label}
                  </Badge>
                ) : null}
              </div>
            ) : null}

            {/* Left-side Download & Delete buttons */}
            <div className="absolute bottom-2.5 left-2.5 z-10 flex items-center gap-1.5 opacity-0 transition-opacity duration-200 group-hover:opacity-100 focus-within:opacity-100">
              {allowDownload && photo.thumbnailUrl ? (
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  title="Download photo"
                  onClick={(event) => {
                    event.stopPropagation();
                    if (photo.thumbnailUrl) {
                      void triggerFileDownload(
                        photo.thumbnailUrl,
                        photo.originalFileName
                      );
                    }
                  }}
                  className="h-8 w-8 rounded-full bg-black/55 text-white shadow-md hover:bg-black/80 hover:text-white"
                >
                  <Download className="h-4 w-4" />
                </Button>
              ) : null}

              {mode === "photographer" && onDeletePhoto ? (
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  title="Delete photo"
                  onClick={(event) => {
                    event.stopPropagation();
                    onDeletePhoto(photo);
                  }}
                  className="h-8 w-8 rounded-full bg-black/55 text-white shadow-md hover:bg-destructive hover:text-white"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              ) : null}

              {photo.clientComment ? (
                <MessageSquare
                  className="ml-0.5 h-3.5 w-3.5 shrink-0 text-white/90 drop-shadow-xs"
                  aria-label="Has comment"
                />
              ) : null}
            </div>

            {/* Right-side larger Select (Heart) button */}
            {allowSelection && onQuickStatusChange ? (
              <div
                className={cn(
                  "absolute bottom-2.5 right-2.5 z-10 transition-opacity duration-200",
                  isFavorited
                    ? "opacity-100"
                    : "opacity-0 group-hover:opacity-100 focus-within:opacity-100"
                )}
              >
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  disabled={selectionDisabled}
                  title={
                    selectionDisabled
                      ? "Selection is locked"
                      : isFavorited
                        ? "Remove selection"
                        : "Select photo"
                  }
                  onClick={(event) => {
                    event.stopPropagation();
                    if (selectionDisabled) return;
                    onQuickStatusChange(
                      photo,
                      isFavorited ? "PENDING" : "SELECT"
                    );
                  }}
                  className={cn(
                    "h-9 w-9 rounded-full shadow-md transition-transform duration-200 hover:scale-110 disabled:cursor-not-allowed disabled:opacity-45",
                    isFavorited
                      ? "bg-rose-500 text-white hover:bg-rose-600"
                      : "bg-black/60 text-white hover:bg-black/80 hover:text-white"
                  )}
                >
                  <Heart
                    className={cn(
                      "h-4.5 w-4.5",
                      isFavorited && "fill-current"
                    )}
                  />
                </Button>
              </div>
            ) : null}
          </motion.figure>
        );
      })}
      </div>
    </>
  );
}
