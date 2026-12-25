"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  Heart,
  Loader2,
  MessageSquare,
  Pause,
  Play,
  RotateCcw,
  Trash2,
  Volume2,
  VolumeX,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  startRomanticMusic,
  stopRomanticMusic,
} from "@/lib/romantic-audio";
import { cn, triggerFileDownload } from "@/lib/utils";
import type {
  ClientPhotoResponseDTO,
  SelectionState,
} from "@/types/photo.types";

interface LightboxModalProps {
  photos: ClientPhotoResponseDTO[];
  activeIndex: number | null;
  onClose: () => void;
  onIndexChange: (nextIndex: number) => void;
  mode: "photographer" | "guest";
  allowSelection?: boolean;
  selectionLocked?: boolean;
  allowDownload?: boolean;
  autoPlaySlideshow?: boolean;
  isUpdatingStatus?: boolean;
  onUpdateStatus?: (
    photoId: string,
    status: SelectionState,
    comment?: string | null
  ) => Promise<void>;
  onDeletePhoto?: (photo: ClientPhotoResponseDTO) => Promise<void>;
}

const SELECTION_OPTIONS: Array<{ value: SelectionState; label: string }> = [
  { value: "SELECT", label: "Selected" },
  { value: "PENDING", label: "Non Selected" },
];

const MAX_COMMENT_LENGTH = 300;

export function LightboxModal({
  photos,
  activeIndex,
  onClose,
  onIndexChange,
  mode,
  allowSelection = true,
  selectionLocked = false,
  allowDownload = true,
  autoPlaySlideshow = false,
  isUpdatingStatus = false,
  onUpdateStatus,
  onDeletePhoto,
}: LightboxModalProps) {
  const isOpen = activeIndex !== null && photos[activeIndex] !== undefined;
  const currentPhoto =
    activeIndex !== null ? photos[activeIndex] ?? null : null;

  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [showInfoPanel, setShowInfoPanel] = useState(false);
  const [draftComment, setDraftComment] = useState("");
  const [draftStatus, setDraftStatus] = useState<SelectionState>("PENDING");
  const [downloadingAll, setDownloadingAll] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [musicOn, setMusicOn] = useState(false);
  const touchStartXRef = useRef<number | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const dragOriginRef = useRef<{
    mouseX: number;
    mouseY: number;
    panX: number;
    panY: number;
    moved: boolean;
  } | null>(null);

  useEffect(() => {
    if (isOpen) {
      setIsPlaying(Boolean(autoPlaySlideshow));
    } else {
      setIsPlaying(false);
      setMusicOn(false);
      stopRomanticMusic();
    }
  }, [autoPlaySlideshow, isOpen]);

  useEffect(() => {
    if (isOpen && musicOn) {
      startRomanticMusic();
    } else {
      stopRomanticMusic();
    }
    return () => {
      stopRomanticMusic();
    };
  }, [isOpen, musicOn]);

  useEffect(() => {
    if (currentPhoto) {
      setZoom(1);
      setPan({ x: 0, y: 0 });
      setIsDragging(false);
      setDraftComment(currentPhoto.clientComment ?? "");
      setDraftStatus(currentPhoto.selectionState);
    }
  }, [currentPhoto]);

  useEffect(() => {
    if (zoom <= 1) {
      setPan({ x: 0, y: 0 });
    }
  }, [zoom]);

  useEffect(() => {
    const stage = stageRef.current;
    if (!isOpen || !stage) return;

    const handleWheel = (event: WheelEvent) => {
      event.preventDefault();
      const delta = event.deltaY < 0 ? 0.25 : -0.25;
      setZoom((prev) => {
        const next = Math.min(4, Math.max(1, Number((prev + delta).toFixed(2))));
        return next;
      });
    };

    stage.addEventListener("wheel", handleWheel, { passive: false });
    return () => stage.removeEventListener("wheel", handleWheel);
  }, [isOpen]);

  const handlePrev = useCallback(() => {
    if (activeIndex === null || photos.length === 0) return;
    onIndexChange((activeIndex - 1 + photos.length) % photos.length);
  }, [activeIndex, onIndexChange, photos.length]);

  const handleNext = useCallback(() => {
    if (activeIndex === null || photos.length === 0) return;
    onIndexChange((activeIndex + 1) % photos.length);
  }, [activeIndex, onIndexChange, photos.length]);

  useEffect(() => {
    if (!isOpen || !isPlaying || photos.length <= 1 || zoom > 1) return;
    const timer = window.setInterval(() => {
      handleNext();
    }, 3500);
    return () => window.clearInterval(timer);
  }, [handleNext, isOpen, isPlaying, photos.length, zoom]);

  const handleSaveSelection = useCallback(
    async (nextStatus: SelectionState) => {
      if (!currentPhoto || !onUpdateStatus || selectionLocked || !allowSelection) {
        return;
      }
      // Public clients can ONLY send SELECT or PENDING to the backend
      const safeStatus: SelectionState =
        mode === "guest" &&
        nextStatus !== "SELECT" &&
        nextStatus !== "PENDING"
          ? "SELECT"
          : nextStatus;
      const previousStatus = currentPhoto.selectionState;
      setDraftStatus(safeStatus);
      try {
        const trimmed = draftComment.trim().slice(0, MAX_COMMENT_LENGTH);
        await onUpdateStatus(currentPhoto.id, safeStatus, trimmed || null);
      } catch {
        setDraftStatus(previousStatus);
      }
    },
    [allowSelection, currentPhoto, draftComment, mode, onUpdateStatus, selectionLocked]
  );

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isTyping =
        target?.tagName === "TEXTAREA" || target?.tagName === "INPUT";

      if (event.key === "Escape") {
        onClose();
        return;
      }
      if (isTyping) return;

      if (event.key === "ArrowLeft") {
        event.preventDefault();
        setIsPlaying(false);
        handlePrev();
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        setIsPlaying(false);
        handleNext();
      } else if (event.key === " " || event.key === "s" || event.key === "S") {
        if (allowSelection && onUpdateStatus && !selectionLocked && currentPhoto) {
          event.preventDefault();
          const next =
            currentPhoto.selectionState === "SELECT" ? "PENDING" : "SELECT";
          void handleSaveSelection(next);
        }
      } else if (event.key === "c" || event.key === "C") {
        if (
          (allowSelection && onUpdateStatus) ||
          (mode === "guest" &&
            (selectionLocked || Boolean(currentPhoto?.clientComment)))
        ) {
          event.preventDefault();
          setShowInfoPanel((prev) => !prev);
        }
      } else if (event.key === "p" || event.key === "P") {
        if (photos.length > 1) {
          event.preventDefault();
          setIsPlaying((prev) => !prev);
        }
      } else if (event.key === "+" || event.key === "=") {
        event.preventDefault();
        setZoom((z) => Math.min(3, Number((z + 0.5).toFixed(2))));
      } else if (event.key === "-") {
        event.preventDefault();
        setZoom((z) => Math.max(1, Number((z - 0.5).toFixed(2))));
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [
    allowSelection,
    currentPhoto,
    handleNext,
    handlePrev,
    handleSaveSelection,
    isOpen,
    mode,
    onClose,
    onUpdateStatus,
    photos.length,
    selectionLocked,
  ]);

  const handleDownloadCurrent = async () => {
    if (!currentPhoto?.thumbnailUrl) return;
    await triggerFileDownload(
      currentPhoto.thumbnailUrl,
      currentPhoto.originalFileName
    );
  };

  const handleBulkDownload = async () => {
    const downloadable = photos.filter((p) => Boolean(p.thumbnailUrl));
    if (downloadable.length === 0) return;

    setDownloadingAll(true);
    toast.info(
      `Starting download of ${downloadable.length} ${downloadable.length === 1 ? "photo" : "photos"}...`
    );
    try {
      for (const photo of downloadable) {
        if (photo.thumbnailUrl) {
          await triggerFileDownload(photo.thumbnailUrl, photo.originalFileName);
          await new Promise((resolve) => window.setTimeout(resolve, 250));
        }
      }
    } finally {
      setDownloadingAll(false);
    }
  };

  if (typeof document === "undefined") {
    return null;
  }

  return createPortal(
    <AnimatePresence>
      {isOpen && currentPhoto && activeIndex !== null ? (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={currentPhoto.originalFileName}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex flex-col bg-black/95 text-white backdrop-blur-md"
        >
          {/* Top toolbar */}
          <div className="flex items-center justify-between gap-4 border-b border-white/10 px-4 py-3 sm:px-6">
            <div className="flex min-w-0 items-center gap-3">
              <span className="shrink-0 text-xs font-medium text-white/60">
                {activeIndex + 1} / {photos.length}
              </span>
              <p className="truncate text-sm font-medium text-white">
                {currentPhoto.originalFileName}
              </p>
              {currentPhoto.width && currentPhoto.height ? (
                <span className="hidden text-xs text-white/50 sm:inline">
                  {currentPhoto.width} × {currentPhoto.height}
                </span>
              ) : null}
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <Button
                variant="ghost"
                size="icon"
                title="Zoom out (-)"
                disabled={zoom <= 1}
                onClick={() =>
                  setZoom((z) => Math.max(1, Number((z - 0.5).toFixed(2))))
                }
                className="h-8 w-8 text-white hover:bg-white/10 hover:text-white"
              >
                <ZoomOut className="h-4 w-4" />
              </Button>
              <span className="hidden w-11 text-center text-xs text-white/75 sm:inline-block">
                {Math.round(zoom * 100)}%
              </span>
              <Button
                variant="ghost"
                size="icon"
                title="Zoom in (+)"
                disabled={zoom >= 3}
                onClick={() =>
                  setZoom((z) => Math.min(3, Number((z + 0.5).toFixed(2))))
                }
                className="h-8 w-8 text-white hover:bg-white/10 hover:text-white"
              >
                <ZoomIn className="h-4 w-4" />
              </Button>
              {zoom > 1 ? (
                <Button
                  variant="ghost"
                  size="icon"
                  title="Reset zoom"
                  onClick={() => setZoom(1)}
                  className="h-8 w-8 text-white hover:bg-white/10 hover:text-white"
                >
                  <RotateCcw className="h-4 w-4" />
                </Button>
              ) : null}

              {photos.length > 1 ? (
                <>
                  <Button
                    variant="ghost"
                    size="sm"
                    title="Toggle Slideshow (P)"
                    onClick={() => setIsPlaying((prev) => !prev)}
                    className={cn(
                      "h-8 gap-1.5 text-xs text-white hover:bg-white/10 hover:text-white",
                      isPlaying && "bg-rose-500/80 hover:bg-rose-600"
                    )}
                  >
                    {isPlaying ? (
                      <Pause className="h-3.5 w-3.5" />
                    ) : (
                      <Play className="h-3.5 w-3.5" />
                    )}
                    <span className="hidden sm:inline">
                      {isPlaying ? "Pause" : "Slideshow"}
                    </span>
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    title={musicOn ? "Mute Romantic Music" : "Play Romantic Music"}
                    onClick={() => setMusicOn((prev) => !prev)}
                    className={cn(
                      "h-8 gap-1.5 text-xs text-white hover:bg-white/10 hover:text-white",
                      musicOn && "bg-emerald-500/75 hover:bg-emerald-600"
                    )}
                  >
                    {musicOn ? (
                      <Volume2 className="h-3.5 w-3.5" />
                    ) : (
                      <VolumeX className="h-3.5 w-3.5" />
                    )}
                    <span className="hidden sm:inline">
                      {musicOn ? "Music On" : "Music"}
                    </span>
                  </Button>
                </>
              ) : null}

              {(allowSelection && onUpdateStatus) ||
              (mode === "guest" &&
                (selectionLocked || Boolean(currentPhoto.clientComment))) ? (
                <Button
                  variant="ghost"
                  size="sm"
                  title="Proofing & Comments (C)"
                  onClick={() => setShowInfoPanel((prev) => !prev)}
                  className={cn(
                    "h-8 gap-1.5 text-xs text-white hover:bg-white/10 hover:text-white",
                    showInfoPanel && "bg-white/15"
                  )}
                >
                  <MessageSquare className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Proofing</span>
                </Button>
              ) : null}

              {allowDownload && currentPhoto.thumbnailUrl ? (
                <>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => void handleDownloadCurrent()}
                    className="h-8 gap-1.5 text-xs text-white hover:bg-white/10 hover:text-white"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Download</span>
                  </Button>
                  {photos.length > 1 ? (
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={downloadingAll}
                      onClick={() => void handleBulkDownload()}
                      className="hidden h-8 gap-1.5 text-xs text-white hover:bg-white/10 hover:text-white md:inline-flex"
                    >
                      {downloadingAll ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Download className="h-3.5 w-3.5" />
                      )}
                      All ({photos.length})
                    </Button>
                  ) : null}
                </>
              ) : null}

              {mode === "photographer" && onDeletePhoto ? (
                <Button
                  variant="ghost"
                  size="icon"
                  title="Delete photo"
                  onClick={() => void onDeletePhoto(currentPhoto)}
                  className="h-8 w-8 text-white/80 hover:bg-destructive hover:text-white"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              ) : null}

              <Button
                variant="ghost"
                size="icon"
                aria-label="Close lightbox"
                onClick={onClose}
                className="h-8 w-8 text-white hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Main stage + optional proofing drawer */}
          <div className="relative flex min-h-0 flex-1 overflow-hidden">
            <div
              className="relative flex flex-1 items-center justify-center overflow-auto p-4 sm:p-10"
              onClick={onClose}
            >
              {photos.length > 1 ? (
                <>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="Previous photo"
                    onClick={(event) => {
                      event.stopPropagation();
                      handlePrev();
                    }}
                    className="fixed left-3 top-1/2 z-40 h-11 w-11 -translate-y-1/2 rounded-full bg-black/55 text-white hover:bg-black/85 hover:text-white sm:left-6"
                  >
                    <ChevronLeft className="h-6 w-6" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="Next photo"
                    onClick={(event) => {
                      event.stopPropagation();
                      handleNext();
                    }}
                    className={cn(
                      "fixed top-1/2 z-40 h-11 w-11 -translate-y-1/2 rounded-full bg-black/55 text-white hover:bg-black/85 hover:text-white",
                      showInfoPanel ? "right-4 lg:right-[21.5rem]" : "right-3 sm:right-6"
                    )}
                  >
                    <ChevronRight className="h-6 w-6" />
                  </Button>
                </>
              ) : null}

              {/* 3D Orbital Carousel: 2 previous + center + 2 upcoming (supports finger swipe & wheel zoom) */}
              <div
                ref={stageRef}
                className="relative flex h-full w-full items-center justify-center overflow-hidden touch-pan-y"
                style={{ perspective: "1400px" }}
                onMouseMove={(event) => {
                  const origin = dragOriginRef.current;
                  if (!origin || zoom <= 1) return;
                  const dx = event.clientX - origin.mouseX;
                  const dy = event.clientY - origin.mouseY;
                  if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
                    origin.moved = true;
                  }
                  setPan({ x: origin.panX + dx, y: origin.panY + dy });
                }}
                onMouseUp={() => {
                  dragOriginRef.current = null;
                  setIsDragging(false);
                }}
                onMouseLeave={() => {
                  dragOriginRef.current = null;
                  setIsDragging(false);
                }}
                onTouchStart={(event) => {
                  touchStartXRef.current = event.touches[0]?.clientX ?? null;
                }}
                onTouchEnd={(event) => {
                  if (zoom > 1 || photos.length <= 1) return;
                  const startX = touchStartXRef.current;
                  const endX = event.changedTouches[0]?.clientX ?? null;
                  touchStartXRef.current = null;
                  if (startX === null || endX === null) return;
                  const delta = endX - startX;
                  if (delta < -45) {
                    setIsPlaying(false);
                    handleNext();
                  } else if (delta > 45) {
                    setIsPlaying(false);
                    handlePrev();
                  }
                }}
              >
                {([-2, -1, 0, 1, 2] as const).map((offset) => {
                  if (photos.length === 0) return null;
                  if (Math.abs(offset) >= photos.length) return null;
                  const targetIndex =
                    (activeIndex + offset + photos.length) % photos.length;
                  // Skip duplicate wrapped items when total photos < 5
                  if (offset !== 0 && targetIndex === activeIndex) return null;
                  if (
                    offset === 2 &&
                    targetIndex ===
                      (activeIndex - 2 + photos.length) % photos.length
                  ) {
                    return null;
                  }
                  if (
                    Math.abs(offset) === 2 &&
                    (targetIndex ===
                      (activeIndex - 1 + photos.length) % photos.length ||
                      targetIndex === (activeIndex + 1) % photos.length)
                  ) {
                    return null;
                  }

                  const photo = photos[targetIndex];
                  if (!photo) return null;

                  const isCenter = offset === 0;
                  // Smooth curved side-to-front carousel: glides from side & scales up to center
                  const xOffset =
                    offset === 0
                      ? "0vw"
                      : offset === -1
                        ? "-32vw"
                        : offset === 1
                          ? "32vw"
                          : offset === -2
                            ? "-48vw"
                            : "48vw";
                  const rotateY =
                    offset === 0
                      ? 0
                      : offset === -1
                        ? 26
                        : offset === 1
                          ? -26
                          : offset === -2
                            ? 38
                            : -38;
                  const scale =
                    offset === 0 ? 1 : Math.abs(offset) === 1 ? 0.68 : 0.46;
                  const zIndex =
                    offset === 0 ? 30 : Math.abs(offset) === 1 ? 20 : 10;
                  const targetOpacity =
                    offset === 0
                      ? 1
                      : zoom > 1
                        ? 0.08
                        : Math.abs(offset) === 1
                          ? 0.82
                          : 0.46;

                  return (
                    <motion.div
                      key={photo.id}
                      initial={{
                        scale: 0.45,
                        opacity: 0,
                        rotateY: offset >= 0 ? -38 : 38,
                        z: -260,
                        x: offset >= 0 ? "58vw" : "-58vw",
                      }}
                      animate={{
                        x: xOffset,
                        scale,
                        rotateY,
                        opacity: targetOpacity,
                        z: isCenter ? 0 : Math.abs(offset) === 1 ? -120 : -240,
                      }}
                      transition={{
                        type: "spring",
                        stiffness: 170,
                        damping: 24,
                        mass: 0.95,
                      }}
                      style={{
                        zIndex,
                        transformStyle: "preserve-3d",
                      }}
                      onClick={(event) => {
                        event.stopPropagation();
                        if (!isCenter) {
                          onIndexChange(targetIndex);
                        }
                      }}
                      onMouseDown={(event) => {
                        if (!isCenter || zoom <= 1) return;
                        event.preventDefault();
                        setIsDragging(true);
                        dragOriginRef.current = {
                          mouseX: event.clientX,
                          mouseY: event.clientY,
                          panX: pan.x,
                          panY: pan.y,
                          moved: false,
                        };
                      }}
                      onDoubleClick={() => {
                        if (isCenter) {
                          setZoom((z) => {
                            const next = z === 1 ? 2 : 1;
                            if (next === 1) setPan({ x: 0, y: 0 });
                            return next;
                          });
                        }
                      }}
                      className={cn(
                        "absolute flex items-center justify-center",
                        !isCenter && "cursor-pointer",
                        isCenter && zoom > 1 && (isDragging ? "cursor-grabbing" : "cursor-grab"),
                        Math.abs(offset) === 2 && "hidden md:flex"
                      )}
                    >
                      {photo.thumbnailUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={photo.thumbnailUrl}
                          alt={photo.originalFileName}
                          draggable={false}
                          style={
                            isCenter
                              ? {
                                  transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                                }
                              : undefined
                          }
                          className={cn(
                            "rounded-xl object-contain shadow-2xl select-none",
                            !isDragging && "transition-transform duration-200 ease-out",
                            isCenter
                              ? "max-h-[68vh] max-w-[48vw] ring-1 ring-white/25"
                              : Math.abs(offset) === 1
                                ? "max-h-[50vh] max-w-[24vw] ring-1 ring-white/15 hover:ring-rose-300/60"
                                : "max-h-[42vh] max-w-[18vw] ring-1 ring-white/15 hover:ring-rose-300/60"
                          )}
                        />
                      ) : (
                        <div className="rounded-xl border border-white/15 px-8 py-12 text-sm text-white/60">
                          Image preview unavailable
                        </div>
                      )}
                    </motion.div>
                  );
                })}
              </div>

              {/* Floating Like / Select Bar */}
              {allowSelection && onUpdateStatus ? (
                <div
                  className="fixed bottom-5 left-1/2 z-40 flex -translate-x-1/2 items-center gap-2 rounded-full border border-white/15 bg-black/70 px-3 py-2 shadow-2xl backdrop-blur-md"
                  onClick={(event) => event.stopPropagation()}
                >
                  <Button
                    type="button"
                    size="sm"
                    title="Select / Unselect (S or Space)"
                    disabled={isUpdatingStatus || selectionLocked}
                    onClick={() =>
                      void handleSaveSelection(
                        currentPhoto.selectionState === "SELECT" ||
                          currentPhoto.selectionState === "APPROVED"
                          ? "PENDING"
                          : "SELECT"
                      )
                    }
                    className={cn(
                      "rounded-full px-4 transition-all",
                      currentPhoto.selectionState === "SELECT" ||
                        currentPhoto.selectionState === "APPROVED"
                        ? "bg-rose-500 text-white hover:bg-rose-600"
                        : "bg-white/15 text-white hover:bg-white/25"
                    )}
                  >
                    <Heart
                      className={cn(
                        "h-4 w-4 transition-transform duration-200",
                        (currentPhoto.selectionState === "SELECT" ||
                          currentPhoto.selectionState === "APPROVED") &&
                          "scale-110 fill-current"
                      )}
                    />
                    {currentPhoto.selectionState === "APPROVED"
                      ? "Approved"
                      : currentPhoto.selectionState === "SELECT"
                        ? "Selected"
                        : "Select"}
                  </Button>
                </div>
              ) : null}
            </div>

            {showInfoPanel &&
            ((allowSelection && onUpdateStatus) ||
              (mode === "guest" &&
                (selectionLocked || Boolean(currentPhoto.clientComment)))) ? (
              <aside className="flex w-full max-w-xs shrink-0 flex-col gap-5 border-l border-white/10 bg-zinc-950/95 p-5 sm:w-80">
                {selectionLocked || !allowSelection ? (
                  <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
                    Selection is locked. Comments and selection changes are disabled.
                  </div>
                ) : null}

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-medium text-white">
                      Selection status
                    </h4>
                    <Badge variant="outline" className="border-white/20 text-white/80">
                      {currentPhoto.selectionState}
                    </Badge>
                  </div>
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    {SELECTION_OPTIONS.map((option) => {
                      const active =
                        draftStatus === option.value ||
                        (option.value === "SELECT" &&
                          draftStatus === "APPROVED");
                      return (
                        <Button
                          key={option.value}
                          type="button"
                          size="sm"
                          variant={active ? "default" : "outline"}
                          disabled={
                            isUpdatingStatus || selectionLocked || !allowSelection
                          }
                          onClick={() => void handleSaveSelection(option.value)}
                          className={cn(
                            "justify-start",
                            active
                              ? "bg-white text-black hover:bg-white/90"
                              : "border-white/15 bg-transparent text-white hover:bg-white/10 hover:text-white"
                          )}
                        >
                          {option.value === "SELECT" ? (
                            <Heart className="h-3.5 w-3.5" />
                          ) : option.value === "APPROVED" ? (
                            <Check className="h-3.5 w-3.5" />
                          ) : null}
                          {option.label}
                        </Button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="lightbox-comment"
                      className="text-xs font-medium text-white/80"
                    >
                      Client note / retouching comment
                    </label>
                    <span className="text-[11px] tabular-nums text-white/50">
                      {draftComment.length}/{MAX_COMMENT_LENGTH}
                    </span>
                  </div>
                  <Textarea
                    id="lightbox-comment"
                    maxLength={MAX_COMMENT_LENGTH}
                    value={draftComment}
                    disabled={
                      isUpdatingStatus || selectionLocked || !allowSelection
                    }
                    onChange={(event) => setDraftComment(event.target.value)}
                    placeholder="Add a note for this photo..."
                    className="border-white/15 bg-white/5 text-white placeholder:text-white/40 disabled:opacity-60"
                  />
                  <Button
                    type="button"
                    size="sm"
                    disabled={
                      isUpdatingStatus || selectionLocked || !allowSelection
                    }
                    onClick={() => void handleSaveSelection(draftStatus)}
                    className="w-full bg-white text-black hover:bg-white/90"
                  >
                    {isUpdatingStatus ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        Saving...
                      </>
                    ) : (
                      "Save note"
                    )}
                  </Button>
                </div>
              </aside>
            ) : null}
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>,
    document.body
  );
}
