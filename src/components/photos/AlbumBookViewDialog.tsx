"use client";

import { motion } from "framer-motion";
import { BookOpen, ChevronLeft, ChevronRight, Heart } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import type {
  ClientPhotoResponseDTO,
  SelectionState,
} from "@/types/photo.types";

interface AlbumBookViewDialogProps {
  albumTitle: string;
  photos: ClientPhotoResponseDTO[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  allowSelection?: boolean;
  selectionLocked?: boolean;
  onToggleSelectPhoto?: (
    photo: ClientPhotoResponseDTO,
    next: SelectionState
  ) => void;
}

type BookSpread = [ClientPhotoResponseDTO, ClientPhotoResponseDTO | null];

interface BookPageContentProps {
  photo: ClientPhotoResponseDTO | null;
  pageNumber: number;
  albumTitle: string;
  side: "left" | "right";
  allowSelection?: boolean;
  selectionLocked?: boolean;
  onToggleSelectPhoto?: (
    photo: ClientPhotoResponseDTO,
    next: SelectionState
  ) => void;
}

function BookPageContent({
  photo,
  pageNumber,
  albumTitle,
  side,
  allowSelection = false,
  selectionLocked = false,
  onToggleSelectPhoto,
}: BookPageContentProps) {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const pageContainerRef = useRef<HTMLDivElement | null>(null);
  const dragOriginRef = useRef<{
    mouseX: number;
    mouseY: number;
    panX: number;
    panY: number;
  } | null>(null);

  useEffect(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setIsDragging(false);
  }, [photo?.id, pageNumber]);

  useEffect(() => {
    if (zoom <= 1) {
      setPan({ x: 0, y: 0 });
    }
  }, [zoom]);

  useEffect(() => {
    const el = pageContainerRef.current;
    if (!el) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const delta = event.deltaY < 0 ? 0.25 : -0.25;
      setZoom((prev) =>
        Math.min(3.5, Math.max(1, Number((prev + delta).toFixed(2))))
      );
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  if (!photo) {
    return (
      <div className="flex h-full flex-col justify-between p-3 sm:p-4">
        <div className="flex h-[32vh] flex-col items-center justify-center rounded-lg border border-dashed border-stone-200 bg-rose-50/40 p-6 text-center sm:h-[52vh] dark:border-stone-800 dark:bg-rose-950/10">
          <Heart className="h-8 w-8 fill-rose-400 text-rose-400" />
          <p className="mt-3 font-sans text-base font-semibold text-foreground">
            {albumTitle}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            End of Wedding Album
          </p>
        </div>
        <div
          className={`mt-2.5 flex shrink-0 items-center text-xs text-muted-foreground ${
            side === "left" ? "justify-start -ml-1" : "justify-end -mr-1"
          }`}
        >
          <span className="font-semibold text-foreground">
            Page {pageNumber}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col justify-between p-3 sm:p-4">
      <div
        ref={pageContainerRef}
        onDoubleClick={() => {
          setZoom((prev) => (prev === 1 ? 2 : 1));
        }}
        onMouseDown={(event) => {
          if (zoom <= 1) return;
          event.preventDefault();
          setIsDragging(true);
          dragOriginRef.current = {
            mouseX: event.clientX,
            mouseY: event.clientY,
            panX: pan.x,
            panY: pan.y,
          };
        }}
        onMouseMove={(event) => {
          const origin = dragOriginRef.current;
          if (!origin || zoom <= 1) return;
          setPan({
            x: origin.panX + (event.clientX - origin.mouseX),
            y: origin.panY + (event.clientY - origin.mouseY),
          });
        }}
        onMouseUp={() => {
          dragOriginRef.current = null;
          setIsDragging(false);
        }}
        onMouseLeave={() => {
          dragOriginRef.current = null;
          setIsDragging(false);
        }}
        className={`relative flex h-[32vh] items-center justify-center overflow-hidden rounded-lg bg-stone-100 shadow-xs sm:h-[52vh] dark:bg-zinc-950 ${
          zoom > 1 ? (isDragging ? "cursor-grabbing" : "cursor-grab") : "cursor-zoom-in"
        }`}
      >
        {photo.thumbnailUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={photo.thumbnailUrl}
            alt={photo.originalFileName}
            draggable={false}
            style={{
              transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            }}
            className={`h-full w-full object-contain select-none ${
              !isDragging ? "transition-transform duration-150 ease-out" : ""
            }`}
          />
        ) : null}
        {zoom > 1 ? (
          <span className="pointer-events-none absolute right-2 top-2 rounded-full bg-black/65 px-2 py-0.5 text-[10px] font-semibold text-white">
            {Math.round(zoom * 100)}%
          </span>
        ) : null}
        {allowSelection && onToggleSelectPhoto ? (
          <Button
            type="button"
            size="sm"
            disabled={selectionLocked}
            onMouseDown={(event) => event.stopPropagation()}
            onClick={(event) => {
              event.stopPropagation();
              if (selectionLocked) return;
              const isSelected =
                photo.selectionState === "SELECT" ||
                photo.selectionState === "APPROVED";
              onToggleSelectPhoto(photo, isSelected ? "PENDING" : "SELECT");
            }}
            className={cn(
              "absolute bottom-2.5 right-2.5 z-10 h-8 gap-1.5 rounded-full px-3 text-xs shadow-lg transition-transform hover:scale-105",
              photo.selectionState === "SELECT" ||
                photo.selectionState === "APPROVED"
                ? "bg-rose-500 text-white hover:bg-rose-600"
                : "bg-black/65 text-white hover:bg-black/85"
            )}
          >
            <Heart
              className={cn(
                "h-3.5 w-3.5",
                (photo.selectionState === "SELECT" ||
                  photo.selectionState === "APPROVED") &&
                  "fill-current"
              )}
            />
            {photo.selectionState === "SELECT" ||
            photo.selectionState === "APPROVED"
              ? "Selected"
              : "Select"}
          </Button>
        ) : null}
      </div>
      {side === "left" ? (
        <div className="mt-2.5 flex shrink-0 items-center justify-between gap-3 text-xs text-muted-foreground">
          <span className="-ml-1 shrink-0 font-semibold text-foreground">
            Page {pageNumber}
          </span>
          <span className="min-w-0 truncate pr-6 text-right">
            {photo.originalFileName}
          </span>
        </div>
      ) : (
        <div className="mt-2.5 flex shrink-0 items-center justify-between gap-3 text-xs text-muted-foreground">
          <span className="shrink-0 pl-6 font-semibold text-foreground">
            Page {pageNumber}
          </span>
          <span className="-mr-1 min-w-0 truncate text-right">
            {photo.originalFileName}
          </span>
        </div>
      )}
    </div>
  );
}

export function AlbumBookViewDialog({
  albumTitle,
  photos,
  open,
  onOpenChange,
  allowSelection = true,
  selectionLocked = false,
  onToggleSelectPhoto,
}: AlbumBookViewDialogProps) {
  const [spreadIndex, setSpreadIndex] = useState(0);
  const [prevSpreadIndex, setPrevSpreadIndex] = useState<number | null>(null);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [flipKey, setFlipKey] = useState(0);
  const [isFlipping, setIsFlipping] = useState(false);
  const [viewMode, setViewMode] = useState<"all" | "selected">("all");
  const touchStartXRef = useRef<number | null>(null);

  const selectedPhotos = useMemo(
    () =>
      photos.filter(
        (p) => p.selectionState === "SELECT" || p.selectionState === "APPROVED"
      ),
    [photos]
  );

  const bookPhotos = useMemo(() => {
    if (viewMode === "selected") {
      return selectedPhotos;
    }
    return photos;
  }, [photos, selectedPhotos, viewMode]);

  const spreads = useMemo(() => {
    const pairs: BookSpread[] = [];
    for (let i = 0; i < bookPhotos.length; i += 2) {
      const left = bookPhotos[i];
      if (!left) continue;
      pairs.push([left, bookPhotos[i + 1] ?? null]);
    }
    return pairs;
  }, [bookPhotos]);

  useEffect(() => {
    if (open) {
      setSpreadIndex(0);
      setPrevSpreadIndex(null);
      setDirection(1);
      setFlipKey(0);
      setIsFlipping(false);
    }
  }, [open]);

  const currentSpread = spreads[spreadIndex] ?? null;
  const previousSpread =
    prevSpreadIndex !== null ? spreads[prevSpreadIndex] ?? null : null;
  const totalSpreads = spreads.length;

  const triggerFlip = useCallback(
    (nextIndex: number, dir: 1 | -1) => {
      if (isFlipping) return;
      setPrevSpreadIndex(spreadIndex);
      setDirection(dir);
      setSpreadIndex(nextIndex);
      setFlipKey((k) => k + 1);
      setIsFlipping(true);
    },
    [isFlipping, spreadIndex]
  );

  const handlePrev = useCallback(() => {
    if (spreadIndex <= 0) return;
    triggerFlip(Math.max(0, spreadIndex - 1), -1);
  }, [spreadIndex, triggerFlip]);

  const handleNext = useCallback(() => {
    if (spreadIndex >= totalSpreads - 1) return;
    triggerFlip(Math.min(totalSpreads - 1, spreadIndex + 1), 1);
  }, [spreadIndex, totalSpreads, triggerFlip]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        handlePrev();
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        handleNext();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleNext, handlePrev, open]);

  // Base static pages visible underneath while the flipping leaf turns
  const baseLeftPhoto =
    isFlipping && direction > 0 && previousSpread
      ? previousSpread[0]
      : currentSpread?.[0] ?? null;
  const baseLeftPageNum =
    isFlipping && direction > 0 && prevSpreadIndex !== null
      ? prevSpreadIndex * 2 + 1
      : spreadIndex * 2 + 1;

  const baseRightPhoto =
    isFlipping && direction < 0 && previousSpread
      ? previousSpread[1]
      : currentSpread?.[1] ?? null;
  const baseRightPageNum =
    isFlipping && direction < 0 && prevSpreadIndex !== null
      ? prevSpreadIndex * 2 + 2
      : spreadIndex * 2 + 2;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex w-[95vw] max-w-[95vw] max-h-[94vh] flex-col overflow-y-auto p-4 sm:max-w-[92vw] sm:p-6">
        <DialogHeader>
          <div className="flex flex-wrap items-center justify-between gap-3 pr-8">
            <div>
              <DialogTitle className="flex items-center gap-2 font-sans text-xl font-bold sm:text-2xl">
                <BookOpen className="h-5 w-5 text-rose-500" />
                Wedding Album Book View
              </DialogTitle>
              <DialogDescription>
                Real 2-page spread preview for{" "}
                <span className="font-medium text-foreground">{albumTitle}</span> (
                {bookPhotos.length}{" "}
                {bookPhotos.length === 1 ? "photo" : "photos"} in album layout).
              </DialogDescription>
            </div>

            {photos.length > 0 ? (
              <div className="inline-flex items-center rounded-full border border-border bg-secondary p-1 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setViewMode("all");
                    setSpreadIndex(0);
                  }}
                  className={cn(
                    "rounded-full px-3 py-1 font-medium transition-all cursor-pointer",
                    viewMode === "all"
                      ? "bg-background text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  All ({photos.length})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setViewMode("selected");
                    setSpreadIndex(0);
                  }}
                  className={cn(
                    "rounded-full px-3 py-1 font-medium transition-all cursor-pointer",
                    viewMode === "selected"
                      ? "bg-rose-500 text-white shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  Selected ({selectedPhotos.length})
                </button>
              </div>
            ) : null}
          </div>
        </DialogHeader>

        {!currentSpread ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border py-16 text-center">
            <BookOpen className="h-9 w-9 text-muted-foreground/50" />
            <p className="mt-2 text-sm font-medium text-foreground">
              No photos available for Book View yet
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Upload photos to preview your 2-page wedding album spreads.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Open Book Container with 3D Perspective & Finger Swipe Support */}
            <div
              onTouchStart={(event) => {
                touchStartXRef.current = event.touches[0]?.clientX ?? null;
              }}
              onTouchEnd={(event) => {
                const startX = touchStartXRef.current;
                const endX = event.changedTouches[0]?.clientX ?? null;
                touchStartXRef.current = null;
                if (startX === null || endX === null) return;
                const delta = endX - startX;
                if (delta < -45) {
                  handleNext();
                } else if (delta > 45) {
                  handlePrev();
                }
              }}
              className="relative overflow-hidden rounded-2xl border border-stone-300/80 bg-gradient-to-b from-stone-200 via-stone-100 to-stone-200 p-2.5 shadow-inner touch-pan-y sm:p-5 dark:border-stone-800 dark:from-stone-950 dark:via-stone-900 dark:to-stone-950"
              style={{ perspective: "2200px" }}
            >
              <div
                className="relative grid grid-cols-1 rounded-xl border border-stone-300 bg-[#fffdf9] shadow-2xl sm:grid-cols-2 dark:border-stone-800 dark:bg-zinc-900"
                style={{ transformStyle: "preserve-3d" }}
              >
                {/* Center Book Spine Shadow */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 left-1/2 z-20 hidden w-10 -translate-x-1/2 bg-gradient-to-r from-black/20 via-black/5 to-black/20 sm:block dark:from-black/50 dark:via-black/15 dark:to-black/50"
                />

                {/* Static Base Left Page */}
                <div className="border-b border-stone-200/80 sm:border-b-0 sm:border-r dark:border-stone-800">
                  <BookPageContent
                    photo={baseLeftPhoto}
                    pageNumber={baseLeftPageNum}
                    albumTitle={albumTitle}
                    side="left"
                    allowSelection={allowSelection}
                    selectionLocked={selectionLocked}
                    onToggleSelectPhoto={onToggleSelectPhoto}
                  />
                </div>

                {/* Static Base Right Page */}
                <div>
                  <BookPageContent
                    photo={baseRightPhoto}
                    pageNumber={baseRightPageNum}
                    albumTitle={albumTitle}
                    side="right"
                    allowSelection={allowSelection}
                    selectionLocked={selectionLocked}
                    onToggleSelectPhoto={onToggleSelectPhoto}
                  />
                </div>

                {/* Real Double-Sided Turning Photo Leaf */}
                {isFlipping && previousSpread ? (
                  <motion.div
                    key={flipKey}
                    initial={{ rotateY: 0, scale: 1 }}
                    animate={{
                      rotateY: direction > 0 ? -180 : 180,
                      scale: [1, 1.03, 1],
                    }}
                    transition={{
                      duration: 0.75,
                      ease: [0.32, 0.72, 0.25, 1],
                    }}
                    onAnimationComplete={() => {
                      setIsFlipping(false);
                      setPrevSpreadIndex(null);
                    }}
                    style={{
                      transformOrigin:
                        direction > 0 ? "left center" : "right center",
                      transformStyle: "preserve-3d",
                    }}
                    className={`pointer-events-none absolute inset-y-0 z-30 hidden w-1/2 shadow-2xl sm:block ${
                      direction > 0 ? "left-1/2" : "left-0"
                    }`}
                  >
                    {/* Front Side of Turning Page (Old Photo lifting up) */}
                    <div
                      style={{ backfaceVisibility: "hidden" }}
                      className="absolute inset-0 bg-[#fffdf9] dark:bg-zinc-900"
                    >
                      <BookPageContent
                        photo={
                          direction > 0 ? previousSpread[1] : previousSpread[0]
                        }
                        pageNumber={
                          (prevSpreadIndex ?? 0) * 2 + (direction > 0 ? 2 : 1)
                        }
                        albumTitle={albumTitle}
                        side={direction > 0 ? "right" : "left"}
                      />
                    </div>

                    {/* Back Side of Turning Page (New Photo landing on opposite side) */}
                    <div
                      style={{
                        backfaceVisibility: "hidden",
                        transform: "rotateY(180deg)",
                      }}
                      className="absolute inset-0 bg-[#fffdf9] dark:bg-zinc-900"
                    >
                      <BookPageContent
                        photo={
                          direction > 0 ? currentSpread[0] : currentSpread[1]
                        }
                        pageNumber={
                          spreadIndex * 2 + (direction > 0 ? 1 : 2)
                        }
                        albumTitle={albumTitle}
                        side={direction > 0 ? "left" : "right"}
                      />
                    </div>
                  </motion.div>
                ) : null}
              </div>
            </div>

            {/* Spread Navigation */}
            <div className="flex items-center justify-between gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={spreadIndex <= 0 || isFlipping}
                onClick={handlePrev}
              >
                <ChevronLeft className="h-4 w-4" />
                Prev Page
              </Button>
              <span className="text-center text-xs font-medium text-muted-foreground">
                Spread {spreadIndex + 1} of {totalSpreads}
                <span className="block text-[10px] font-normal sm:hidden">
                  Swipe left/right to turn page
                </span>
              </span>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={spreadIndex >= totalSpreads - 1 || isFlipping}
                onClick={handleNext}
              >
                Next Page
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
