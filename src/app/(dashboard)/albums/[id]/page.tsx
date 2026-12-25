"use client";

import {
  ArrowLeft,
  BookOpen,
  Calendar,
  CheckCircle2,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Columns2,
  Eye,
  Folder,
  FolderInput,
  FolderPlus,
  Globe,
  Heart,
  ImagePlus,
  Images,
  Loader2,
  Lock,
  MessageSquare,
  Pencil,
  RotateCcw,
  Search,
  Share2,
  Trash2,
  X,
} from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { AlbumExportControls } from "@/components/albums/AlbumExportControls";
import { CreateAlbumDialog } from "@/components/albums/CreateAlbumDialog";
import { ShareLinkDialog } from "@/components/albums/ShareLinkDialog";
import { EmptyState } from "@/components/common/EmptyState";
import {
  AlbumDetailHeaderSkeleton,
  PhotoGridSkeleton,
} from "@/components/common/PageSkeleton";
import { BatchUploadDropzone } from "@/components/photos/BatchUploadDropzone";
import { PhotoMasonryGrid } from "@/components/photos/PhotoMasonryGrid";
import { UploadQueuePanel } from "@/components/photos/UploadQueuePanel";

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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { useAlbumFolders } from "@/hooks/useAlbumFolders";
import {
  useAlbum,
  useDeleteAlbum,
  useReopenSelection,
} from "@/hooks/useAlbums";
import { useBatchUpload } from "@/hooks/useBatchUpload";
import {
  useInfiniteAlbumPhotos,
  useDeletePhoto,
  useDeletePhotosBatch,
  useUpdatePhotoStatus,
} from "@/hooks/usePhotos";
import { getErrorMessage } from "@/lib/api-client";
import {
  ALBUM_ACCEPTED_EVENT,
  acceptAlbumSubmission,
  isAlbumSubmissionAccepted,
} from "@/lib/credit-wallet";
import { cn, formatDate } from "@/lib/utils";
import type {
  ClientPhotoResponseDTO,
  SelectionState,
} from "@/types/photo.types";

const PAGE_SIZE = 100;

const FILTER_TABS: Array<{ label: string; value: SelectionState | "ALL" }> = [
  { label: "All", value: "ALL" },
  { label: "Selected", value: "SELECT" },
  { label: "Approved", value: "APPROVED" },
  { label: "Non Selected", value: "PENDING" },
];

const SUGGESTED_FOLDERS = [
  "Pre-Wedding",
  "Haldi",
  "Mehandi",
  "Sangeet",
  "Wedding",
  "Reception",
];

type PendingPhotoDelete =
  | { type: "batch"; ids: string[] }
  | { type: "single"; photo: ClientPhotoResponseDTO }
  | null;

export default function AlbumDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const albumId = typeof params.id === "string" ? params.id : "";

  const [statusFilter, setStatusFilter] = useState<SelectionState | "ALL">(
    "ALL"
  );
  const [activeFolder, setActiveFolder] = useState<string>("ALL");
  const loadMoreRef = useRef<HTMLDivElement | null>(null);
  const [filenameSearch, setFilenameSearch] = useState("");
  const [showFolderPopup, setShowFolderPopup] = useState(false);
  const [compareOpen, setCompareOpen] = useState(false);
  const [bookViewOpen, setBookViewOpen] = useState(false);
  const [accepted, setAccepted] = useState(false);

  useEffect(() => {
    setAccepted(isAlbumSubmissionAccepted(albumId));
    const syncAccepted = () => setAccepted(isAlbumSubmissionAccepted(albumId));
    window.addEventListener(ALBUM_ACCEPTED_EVENT, syncAccepted);
    return () => window.removeEventListener(ALBUM_ACCEPTED_EVENT, syncAccepted);
  }, [albumId]);
  const [newFolderOpen, setNewFolderOpen] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");
  const [newFolderError, setNewFolderError] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [shareOpen, setShareOpen] = useState(false);
  const [renameOpen, setRenameOpen] = useState(false);
  const [deleteAlbumOpen, setDeleteAlbumOpen] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<PendingPhotoDelete>(null);
  const [draggedFolder, setDraggedFolder] = useState<string | null>(null);
  const addMoreInputRef = useRef<HTMLInputElement>(null);

  const activeFilter = statusFilter === "ALL" ? undefined : statusFilter;

  const {
    data: album,
    isLoading: albumLoading,
    isError: albumError,
    error: albumErrorObj,
    refetch: refetchAlbum,
  } = useAlbum(albumId);

  const {
    data: photosPages,
    isLoading: photosLoading,
    isFetching: photosFetching,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
  } = useInfiniteAlbumPhotos(albumId, PAGE_SIZE, activeFilter);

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

  const updateStatusMutation = useUpdatePhotoStatus(albumId);
  const deletePhotoMutation = useDeletePhoto(albumId);
  const deleteBatchMutation = useDeletePhotosBatch(albumId);
  const deleteAlbumMutation = useDeleteAlbum();
  const reopenSelectionMutation = useReopenSelection(albumId);

  useEffect(() => {
    if (activeFolder === "ALL" || activeFolder === "__UNCATEGORIZED__") {
      setShowFolderPopup(false);
      return;
    }
    setShowFolderPopup(true);
    const timer = window.setTimeout(() => setShowFolderPopup(false), 2000);
    return () => window.clearTimeout(timer);
  }, [activeFolder]);

  const {
    queue,
    isUploading,
    stats,
    enqueueFiles,
    retryItem,
    retryAllFailed,
    clearCompleted,
    clearQueue,
  } = useBatchUpload(albumId);

  const photos = useMemo(
    () => photosPages?.pages.flatMap((pageData) => pageData.content) ?? [],
    [photosPages]
  );
  const totalElements = photosPages?.pages[0]?.totalElements ?? 0;
  const totalPhotosCount = album?.totalPhotos ?? totalElements;
  const hasUploadedPhotos = totalPhotosCount > 0 || photos.length > 0;
  const selectedCount = album?.selectedCount ?? 0;
  const commentedCount = useMemo(
    () => photos.filter((p) => Boolean(p.clientComment?.trim())).length,
    [photos]
  );

  const {
    folders,
    getPhotoFolder,
    createFolder,
    deleteFolder,
    assignPhotosToFolder,
    moveFolder,
    reorderFolders,
  } = useAlbumFolders(albumId, photos);

  const folderCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    let uncategorized = 0;
    for (const photo of photos) {
      const folder = getPhotoFolder(photo);
      if (folder) {
        counts[folder] = (counts[folder] ?? 0) + 1;
      } else {
        uncategorized += 1;
      }
    }
    return { counts, uncategorized };
  }, [getPhotoFolder, photos]);

  const visiblePhotos = useMemo(() => {
    // Frontend safety filter on top of backend selectionState filtering (backend remains source of truth)
    const statusFiltered =
      statusFilter === "ALL"
        ? photos
        : photos.filter((photo) => photo.selectionState === statusFilter);

    const folderFiltered =
      activeFolder === "ALL"
        ? statusFiltered
        : activeFolder === "__UNCATEGORIZED__"
          ? statusFiltered.filter((photo) => getPhotoFolder(photo) === null)
          : statusFiltered.filter(
              (photo) => getPhotoFolder(photo) === activeFolder
            );

    const term = filenameSearch.trim().toLowerCase();
    if (!term) return folderFiltered;
    return folderFiltered.filter((photo) =>
      photo.originalFileName.toLowerCase().includes(term)
    );
  }, [activeFolder, filenameSearch, getPhotoFolder, photos, statusFilter]);

  const uploadTargetFolder =
    activeFolder !== "ALL" && activeFolder !== "__UNCATEGORIZED__"
      ? activeFolder
      : null;

  const handleToggleSelect = (photoId: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(photoId)) {
        next.delete(photoId);
      } else {
        next.add(photoId);
      }
      return next;
    });
  };

  const handleAllSelect = () => {
    setSelectedIds(new Set(visiblePhotos.map((p) => p.id)));
  };

  const handleUnselectAll = () => {
    setSelectedIds(new Set());
  };

  const handleConfirmPhotoDelete = async () => {
    if (!pendingDelete) return;

    if (pendingDelete.type === "batch") {
      await deleteBatchMutation.mutateAsync(pendingDelete.ids);
      setSelectedIds(new Set());
      setPendingDelete(null);
      return;
    }

    const photo = pendingDelete.photo;
    await deletePhotoMutation.mutateAsync(photo.id);
    setSelectedIds((prev) => {
      const next = new Set(prev);
      next.delete(photo.id);
      return next;
    });
    if (lightboxIndex !== null) {
      if (visiblePhotos.length <= 1) {
        setLightboxIndex(null);
      } else if (lightboxIndex >= visiblePhotos.length - 1) {
        setLightboxIndex(visiblePhotos.length - 2);
      }
    }
    setPendingDelete(null);
  };

  const handleCreateFolderSubmit = (rawName?: string) => {
    const targetName = rawName ?? newFolderName;
    const result = createFolder(targetName);
    if (!result.ok) {
      setNewFolderError(result.error ?? "Invalid folder name");
      return;
    }
    if (result.name) {
      setActiveFolder(result.name);
      toast.success(`Folder "${result.name}" created`);
    }
    setNewFolderName("");
    setNewFolderError(null);
    setNewFolderOpen(false);
  };

  const handleMoveSelectedToFolder = (folderName: string | null) => {
    const ids = Array.from(selectedIds);
    if (ids.length === 0) return;
    assignPhotosToFolder(ids, folderName);
    toast.success(
      folderName
        ? `Moved ${ids.length} ${ids.length === 1 ? "photo" : "photos"} to "${folderName}"`
        : `Removed ${ids.length} ${ids.length === 1 ? "photo" : "photos"} from folder`
    );
    setSelectedIds(new Set());
  };

  const handleDeleteAlbum = async () => {
    if (!album) return;
    await deleteAlbumMutation.mutateAsync(album.id);
    setDeleteAlbumOpen(false);
    router.replace("/albums");
  };

  if (albumLoading) {
    return (
      <div className="space-y-8">
        <AlbumDetailHeaderSkeleton />
        <PhotoGridSkeleton count={8} />
      </div>
    );
  }

  if (albumError || !album) {
    return (
      <EmptyState
        icon={Images}
        title="Album not found"
        description={getErrorMessage(
          albumErrorObj,
          "This album does not exist or you do not have access to it."
        )}
        action={
          <Button asChild>
            <Link href="/albums">
              <ArrowLeft className="h-4 w-4" />
              Back to albums
            </Link>
          </Button>
        }
      />
    );
  }

  return (
    <div className="animate-book-open space-y-8 rounded-2xl border border-border/70 bg-card/65 p-5 shadow-sm sm:p-8">
      {/* Header */}
      <div className="space-y-4">
        <Link
          href="/albums"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          All albums
        </Link>

        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="font-sans text-3xl font-medium tracking-tight text-foreground">
                {album.title}
              </h1>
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
                <Badge variant="warning">
                  <CheckCircle2 className="h-3 w-3" />
                  Submitted by Client
                </Badge>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5 font-medium tabular-nums text-foreground">
                <Images className="h-3.5 w-3.5 text-stone-600 dark:text-stone-400" />
                All: {totalPhotosCount}
              </span>
              <span className="inline-flex items-center gap-1.5 font-medium tabular-nums text-foreground">
                <Heart className="h-3.5 w-3.5 fill-rose-600 text-rose-600" />
                Selected: {selectedCount}
                {album.maxSelectionLimit != null
                  ? ` / ${album.maxSelectionLimit}`
                  : ""}
              </span>
              <span className="inline-flex items-center gap-1.5 font-medium tabular-nums text-foreground">
                <MessageSquare className="h-3.5 w-3.5 text-amber-700 dark:text-amber-400" />
                Comments: {commentedCount}
              </span>
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <Eye className="h-3.5 w-3.5" />
                {album.viewCount ?? 0} guest views
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5" />
                Created {formatDate(album.createdAt)}
              </span>
            </div>

            {(() => {
              const limit =
                album.maxSelectionLimit != null && album.maxSelectionLimit > 0
                  ? album.maxSelectionLimit
                  : 0;
              if (limit <= 0) return null;
              const pct = Math.min(100, Math.round((selectedCount / limit) * 100));
              return (
                <div className="max-w-md space-y-1 pt-1">
                  <div className="flex items-center justify-between text-[11px] font-medium text-muted-foreground">
                    <span>
                      Selection Progress: {selectedCount} / {limit} Allowed
                    </span>
                    <span className="tabular-nums text-foreground">{pct}%</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-secondary">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-rose-400 to-emerald-500 transition-all duration-500 ease-out"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })()}
          </div>

          {/* Top center preview thumbnails removed as requested */}

          <div className="flex flex-wrap items-center gap-2">
            {album.selectionSubmitted ? (
              <>
                <Button
                  type="button"
                  size="sm"
                  disabled={accepted}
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
                  className={cn(
                    accepted
                      ? "bg-emerald-600 text-white opacity-100 hover:bg-emerald-600"
                      : "bg-amber-500 text-white hover:bg-emerald-600"
                  )}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {accepted ? "Accepted" : "Accept Selection"}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={reopenSelectionMutation.isPending}
                  onClick={() => void reopenSelectionMutation.mutateAsync()}
                >
                  {reopenSelectionMutation.isPending ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <RotateCcw className="h-3.5 w-3.5" />
                  )}
                  Reopen Selection
                </Button>
              </>
            ) : null}
            <Button variant="outline" size="sm" onClick={() => setRenameOpen(true)}>
              <Pencil className="h-3.5 w-3.5" />
              Rename
            </Button>
            {photos.length > 0 ? (
              <Button
                variant="outline"
                size="sm"
                data-tour="album-book-view"
                onClick={() => setBookViewOpen(true)}
              >
                <BookOpen className="h-3.5 w-3.5" />
                Book View
              </Button>
            ) : null}
            {hasUploadedPhotos ? (
              <>
                <input
                  ref={addMoreInputRef}
                  type="file"
                  multiple
                  accept="image/jpeg,image/jpg,image/png,image/webp"
                  className="hidden"
                  onChange={(event) => {
                    const selected = event.target.files;
                    if (selected && selected.length > 0) {
                      void enqueueFiles(Array.from(selected), uploadTargetFolder);
                    }
                    event.target.value = "";
                  }}
                />
                <Button
                  size="sm"
                  className="shadow-sm ring-1 ring-rose-300/60 transition-all hover:shadow-md hover:ring-rose-400"
                  onClick={() => addMoreInputRef.current?.click()}
                >
                  <ImagePlus className="h-3.5 w-3.5" />
                  Add more photo
                </Button>
              </>
            ) : null}
            <Button
              variant="ghost"
              size="icon"
              aria-label="Delete album"
              onClick={() => setDeleteAlbumOpen(true)}
              className="h-8 w-8 text-muted-foreground hover:text-destructive"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Export Actions moved next to All Folders row below */}
        {/*
        <div className="flex flex-col gap-2 rounded-2xl border border-border bg-card/60 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-xs text-muted-foreground">
            <span className="font-medium text-foreground">
              Client Selection Export
            </span>{" "}
            — Copy filenames for Lightroom, auto-copy local originals, or
            download CSV.
          </div>
          <AlbumExportControls
            albumId={album.id}
            albumTitle={album.title}
          />
        </div>
        */}
      </div>

      {/* Batch Uploader */}
      <div className="space-y-4">
        {!hasUploadedPhotos ? (
          <BatchUploadDropzone
            onFilesSelected={(files) =>
              void enqueueFiles(files, uploadTargetFolder)
            }
          />
        ) : null}
        <UploadQueuePanel
          queue={queue}
          isUploading={isUploading}
          stats={stats}
          onRetryItem={(localId) => void retryItem(localId)}
          onRetryAllFailed={() => void retryAllFailed()}
          onClearCompleted={clearCompleted}
          onClearQueue={clearQueue}
        />
      </div>

      <Separator />

      {/* Category Folders Bar */}
      <div className="space-y-2.5" data-tour="album-folders">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-3 text-xs font-semibold tracking-tight text-stone-700 dark:text-stone-300">
            <span className="inline-flex items-center gap-2">
              <Folder className="h-4 w-4 text-stone-500" />
              <span>Photo Folders / Categories</span>
            </span>
            {uploadTargetFolder && showFolderPopup ? (
              <div className="inline-flex items-center gap-3 px-1 py-0.5 text-xs font-normal text-stone-600 dark:text-stone-300">
                <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                  <Folder className="h-3.5 w-3.5 text-amber-700 dark:text-amber-400" />
                  Uploading into category folder:{" "}
                  <strong className="font-semibold text-stone-900 dark:text-stone-100">
                    {uploadTargetFolder}
                  </strong>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setActiveFolder("ALL");
                    setShowFolderPopup(false);
                  }}
                  className="whitespace-nowrap text-xs font-medium text-stone-500 hover:text-stone-900 dark:hover:text-stone-100"
                >
                  Upload to All
                </button>
              </div>
            ) : null}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setActiveFolder("ALL");
                setSelectedIds(new Set());
              }}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-all cursor-pointer",
                activeFolder === "ALL"
                  ? "border-stone-900 bg-stone-900 text-white dark:border-stone-100 dark:bg-stone-100 dark:text-stone-900"
                  : "border-stone-200/80 bg-white text-stone-600 hover:border-stone-300 hover:text-stone-900 dark:border-stone-800 dark:bg-stone-950 dark:text-stone-400 dark:hover:text-stone-100"
              )}
            >
              All Folders
              <span className="opacity-75 tabular-nums">({photos.length})</span>
            </button>

            {folders.map((folder, index) => {
              const active = activeFolder === folder;
              const count = folderCounts.counts[folder] ?? 0;
              return (
                <div
                  key={folder}
                  draggable
                  onDragStart={() => setDraggedFolder(folder)}
                  onDragOver={(event) => {
                    if (draggedFolder && draggedFolder !== folder) {
                      event.preventDefault();
                    }
                  }}
                  onDrop={(event) => {
                    event.preventDefault();
                    if (draggedFolder && draggedFolder !== folder) {
                      reorderFolders(draggedFolder, folder);
                    }
                    setDraggedFolder(null);
                  }}
                  onDragEnd={() => setDraggedFolder(null)}
                  className={cn(
                    "group inline-flex items-center rounded-full border text-xs font-medium transition-all",
                    active
                      ? "border-stone-900 bg-stone-900 text-white dark:border-stone-100 dark:bg-stone-100 dark:text-stone-900"
                      : "border-stone-200/80 bg-white text-stone-700 hover:border-stone-300 dark:border-stone-800 dark:bg-stone-950 dark:text-stone-300",
                    draggedFolder === folder && "opacity-50"
                  )}
                >
                  {folders.length > 1 && index > 0 ? (
                    <button
                      type="button"
                      title={`Move "${folder}" left`}
                      aria-label={`Move ${folder} left`}
                      onClick={() => moveFolder(folder, "left")}
                      className={cn(
                        "ml-1 rounded-full p-0.5 opacity-60 transition-opacity hover:opacity-100 cursor-pointer",
                        active
                          ? "hover:bg-white/20"
                          : "hover:bg-stone-100 dark:hover:bg-stone-800"
                      )}
                    >
                      <ChevronLeft className="h-3 w-3" />
                    </button>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => {
                      setActiveFolder(folder);
                      setSelectedIds(new Set());
                    }}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 cursor-pointer"
                  >
                    <Folder className="h-3 w-3" />
                    <span>{folder}</span>
                    <span className="opacity-75 tabular-nums">({count})</span>
                  </button>
                  {folders.length > 1 && index < folders.length - 1 ? (
                    <button
                      type="button"
                      title={`Move "${folder}" right`}
                      aria-label={`Move ${folder} right`}
                      onClick={() => moveFolder(folder, "right")}
                      className={cn(
                        "rounded-full p-0.5 opacity-60 transition-opacity hover:opacity-100 cursor-pointer",
                        active
                          ? "hover:bg-white/20"
                          : "hover:bg-stone-100 dark:hover:bg-stone-800"
                      )}
                    >
                      <ChevronRight className="h-3 w-3" />
                    </button>
                  ) : null}
                  <button
                    type="button"
                    title={`Remove folder "${folder}"`}
                    aria-label={`Remove folder ${folder}`}
                    onClick={() => {
                      deleteFolder(folder);
                      if (activeFolder === folder) {
                        setActiveFolder("ALL");
                      }
                      toast.info(`Removed folder "${folder}" (photos kept in album)`);
                    }}
                    className={cn(
                      "mr-1.5 rounded-full p-0.5 transition-colors cursor-pointer",
                      active
                        ? "hover:bg-white/20"
                        : "text-stone-400 hover:bg-stone-100 hover:text-stone-700 dark:hover:bg-stone-800"
                    )}
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              );
            })}

            {folders.length > 0 && folderCounts.uncategorized > 0 ? (
              <button
                type="button"
                onClick={() => {
                  setActiveFolder("__UNCATEGORIZED__");
                  setSelectedIds(new Set());
                }}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-all cursor-pointer",
                  activeFolder === "__UNCATEGORIZED__"
                    ? "border-stone-900 bg-stone-900 text-white dark:border-stone-100 dark:bg-stone-100 dark:text-stone-900"
                    : "border-stone-200/80 bg-white text-stone-600 hover:border-stone-300 hover:text-stone-900 dark:border-stone-800 dark:bg-stone-950 dark:text-stone-400 dark:hover:text-stone-100"
                )}
              >
                Uncategorized
                <span className="opacity-75 tabular-nums">
                  ({folderCounts.uncategorized})
                </span>
              </button>
            ) : null}
          </div>

          <AlbumExportControls
            albumId={album.id}
            albumTitle={album.title}
            getFolderName={(photoId) => {
              const photo = photos.find((p) => p.id === photoId);
              return photo ? (getPhotoFolder(photo) ?? null) : null;
            }}
            leadingActions={
              <>
                <Button
                  type="button"
                  size="icon"
                  variant="outline"
                  aria-label="New Folder"
                  title="New Folder"
                  className="h-8 w-8"
                  onClick={() => {
                    setNewFolderName("");
                    setNewFolderError(null);
                    setNewFolderOpen(true);
                  }}
                >
                  <FolderPlus className="h-4 w-4" />
                </Button>
                <Button size="sm" data-tour="album-share" onClick={() => setShareOpen(true)}>
                  <Share2 className="h-3.5 w-3.5" />
                  Share
                </Button>
              </>
            }
          />
        </div>
      </div>

      {/* Filter & Bulk Action Toolbar */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {FILTER_TABS.map((tab) => {
              const active = statusFilter === tab.value;
              return (
                <button
                  key={tab.value}
                  type="button"
                  onClick={() => {
                    setStatusFilter(tab.value);
                    setSelectedIds(new Set());
                    void refetchAlbum();
                  }}
                  className={cn(
                    "rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                    active
                      ? "bg-primary text-primary-foreground"
                      : "bg-secondary text-muted-foreground hover:bg-accent hover:text-foreground"
                  )}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="relative w-52 sm:w-60">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={filenameSearch}
              onChange={(event) => setFilenameSearch(event.target.value)}
              placeholder="Search filename (DSC_0142)..."
              className="h-8 pl-8 text-xs"
              aria-label="Search photos by filename"
            />
          </div>
        </div>

        {visiblePhotos.length > 0 ? (
          <div className="flex flex-wrap items-center gap-2">
            {selectedIds.size > 0 ? (
              <>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button size="sm" variant="outline">
                      <FolderInput className="h-3.5 w-3.5" />
                      Move to Folder
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    {folders.length > 0 ? (
                      <>
                        {folders.map((folder) => (
                          <DropdownMenuItem
                            key={folder}
                            onClick={() => handleMoveSelectedToFolder(folder)}
                          >
                            <Folder className="h-3.5 w-3.5" />
                            {folder}
                          </DropdownMenuItem>
                        ))}
                        <DropdownMenuSeparator />
                      </>
                    ) : null}
                    <DropdownMenuItem
                      onClick={() => handleMoveSelectedToFolder(null)}
                    >
                      Uncategorized
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => {
                        setNewFolderName("");
                        setNewFolderError(null);
                        setNewFolderOpen(true);
                      }}
                    >
                      <FolderPlus className="h-3.5 w-3.5" />
                      Create New Folder...
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>

                {selectedIds.size === 2 ? (
                  <Button
                    size="sm"
                    onClick={() => setCompareOpen(true)}
                  >
                    <Columns2 className="h-3.5 w-3.5" />
                    Compare (2)
                  </Button>
                ) : null}

                <Button
                  size="sm"
                  variant="destructive"
                  disabled={deleteBatchMutation.isPending}
                  onClick={() =>
                    setPendingDelete({
                      type: "batch",
                      ids: Array.from(selectedIds),
                    })
                  }
                >
                  {deleteBatchMutation.isPending ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Trash2 className="h-3.5 w-3.5" />
                  )}
                  Delete ({selectedIds.size})
                </Button>

                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleUnselectAll}
                >
                  <X className="h-3.5 w-3.5" />
                  Unselect
                </Button>

                {selectedIds.size < visiblePhotos.length ? (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={handleAllSelect}
                  >
                    <CheckSquare className="h-3.5 w-3.5" />
                    All Select
                  </Button>
                ) : null}
              </>
            ) : (
              <Button
                size="sm"
                variant="outline"
                onClick={handleAllSelect}
              >
                <CheckSquare className="h-3.5 w-3.5" />
                All Select
              </Button>
            )}
          </div>
        ) : null}
      </div>

      {/* Gallery Grid */}
      {photosLoading ? (
        <PhotoGridSkeleton count={12} />
      ) : visiblePhotos.length === 0 ? (
        <EmptyState
          icon={Images}
          title={
            activeFolder !== "ALL"
              ? "No photos in this folder"
              : statusFilter === "ALL"
                ? "This album is empty"
                : `No ${statusFilter === "PENDING" ? "non-selected" : statusFilter.toLowerCase()} photos`
          }
          description={
            activeFolder !== "ALL"
              ? "Upload photos while this folder is selected or move existing photos here."
              : statusFilter === "ALL"
                ? "Drag and drop wedding photos into the upload area above to build this gallery."
                : "Switch back to All to view every uploaded photo in this album."
          }
          action={
            activeFolder !== "ALL" ? (
              <Button
                variant="outline"
                onClick={() => setActiveFolder("ALL")}
              >
                Show all folders
              </Button>
            ) : statusFilter !== "ALL" ? (
              <Button
                variant="outline"
                onClick={() => {
                  setStatusFilter("ALL");
                }}
              >
                Show all photos
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className={cn(photosFetching && "opacity-75 transition-opacity")}>
          <PhotoMasonryGrid
            photos={visiblePhotos}
            mode="photographer"
            selectedIds={selectedIds}
            onToggleSelect={handleToggleSelect}
            onOpenLightbox={(idx) => setLightboxIndex(idx)}
            getPhotoFolder={getPhotoFolder}
            onQuickStatusChange={(photo, next) =>
              void updateStatusMutation.mutateAsync({
                photoId: photo.id,
                status: next,
                comment: photo.clientComment ?? null,
              })
            }
            onDeletePhoto={(photo) =>
              setPendingDelete({ type: "single", photo })
            }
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

      {/* Modals */}
      <LightboxModal
        photos={visiblePhotos}
        activeIndex={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onIndexChange={setLightboxIndex}
        mode="photographer"
        allowSelection
        allowDownload
        isUpdatingStatus={updateStatusMutation.isPending}
        onUpdateStatus={async (photoId, status, comment) => {
          await updateStatusMutation.mutateAsync({ photoId, status, comment });
        }}
        onDeletePhoto={async (photo) => {
          setPendingDelete({ type: "single", photo });
        }}
      />

      {/* Photo Delete Confirmation Modal (Yes / No with No highlighted) */}
      <Dialog
        open={Boolean(pendingDelete)}
        onOpenChange={(open) => {
          if (!open) setPendingDelete(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold tracking-tight">
              Delete{" "}
              {pendingDelete?.type === "batch"
                ? `${pendingDelete.ids.length} selected ${pendingDelete.ids.length === 1 ? "photo" : "photos"
                }`
                : "photo"}
              ?
            </DialogTitle>
            <DialogDescription>
              {pendingDelete?.type === "batch"
                ? `Are you sure you want to permanently delete ${pendingDelete.ids.length} selected ${pendingDelete.ids.length === 1 ? "photo" : "photos"
                }?`
                : pendingDelete?.type === "single"
                  ? `Are you sure you want to permanently delete "${pendingDelete.photo.originalFileName}"?`
                  : ""}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              disabled={
                deleteBatchMutation.isPending || deletePhotoMutation.isPending
              }
              onClick={() => void handleConfirmPhotoDelete()}
              className="border-rose-200 text-rose-600 hover:bg-rose-50 hover:text-rose-700 dark:border-rose-500/30 dark:text-rose-400 dark:hover:bg-rose-500/10"
            >
              {deleteBatchMutation.isPending || deletePhotoMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Deleting...
                </>
              ) : (
                "Yes"
              )}
            </Button>
            <Button
              type="button"
              variant="default"
              autoFocus
              disabled={
                deleteBatchMutation.isPending || deletePhotoMutation.isPending
              }
              onClick={() => setPendingDelete(null)}
            >
              No
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* New Category Folder Modal */}
      <Dialog open={newFolderOpen} onOpenChange={setNewFolderOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold tracking-tight">
              Create Photo Folder
            </DialogTitle>
            <DialogDescription>
              Organize album photos by ceremony or category (e.g., Haldi,
              Mehndi, Reception).
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={(event) => {
              event.preventDefault();
              handleCreateFolderSubmit();
            }}
            className="space-y-4 pt-1"
          >
            <div className="space-y-2">
              <Label htmlFor="new-folder-name">Folder name</Label>
              <Input
                id="new-folder-name"
                value={newFolderName}
                onChange={(event) => {
                  setNewFolderName(event.target.value);
                  setNewFolderError(null);
                }}
                placeholder="e.g., Haldi Ceremony"
                autoFocus
              />
              {newFolderError ? (
                <p className="text-xs font-medium text-rose-600">
                  {newFolderError}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <p className="text-xs text-stone-500 dark:text-stone-400">
                Quick categories:
              </p>
              <div className="flex flex-wrap gap-1.5">
                {SUGGESTED_FOLDERS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setNewFolderName(preset)}
                    className="rounded-full border border-stone-200/80 bg-stone-50 px-2.5 py-1 text-xs font-medium text-stone-700 transition-colors hover:border-stone-300 hover:bg-stone-100 cursor-pointer dark:border-stone-800 dark:bg-stone-900 dark:text-stone-300"
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>

            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setNewFolderOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit">
                <FolderPlus className="h-4 w-4" />
                Create Folder
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ShareLinkDialog
        album={album}
        open={shareOpen}
        onOpenChange={setShareOpen}
      />

      <CreateAlbumDialog
        open={renameOpen}
        onOpenChange={setRenameOpen}
        editingAlbum={album}
      />

      <AlbumBookViewDialog
        albumTitle={album.title}
        photos={photos}
        open={bookViewOpen}
        onOpenChange={setBookViewOpen}
        onToggleSelectPhoto={(photo, next) =>
          void updateStatusMutation.mutateAsync({
            photoId: photo.id,
            status: next,
            comment: photo.clientComment ?? null,
          })
        }
      />

      <ComparePhotosDialog
        photos={visiblePhotos.filter((p) => selectedIds.has(p.id))}
        open={compareOpen}
        onOpenChange={setCompareOpen}
        onToggleSelectPhoto={(photo, next) =>
          void updateStatusMutation.mutateAsync({
            photoId: photo.id,
            status: next,
            comment: photo.clientComment ?? null,
          })
        }
      />

      <Dialog open={deleteAlbumOpen} onOpenChange={setDeleteAlbumOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-serif text-xl font-medium">
              Delete album?
            </DialogTitle>
            <DialogDescription>
              This will permanently remove{" "}
              <span className="font-medium text-foreground">{album.title}</span>{" "}
              from your studio and revoke guest access.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="pt-2">
            <Button
              variant="outline"
              onClick={() => void handleDeleteAlbum()}
              disabled={deleteAlbumMutation.isPending}
              className="border-rose-200 text-rose-600 hover:bg-rose-50 hover:text-rose-700 dark:border-rose-500/30 dark:text-rose-400"
            >
              {deleteAlbumMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Deleting...
                </>
              ) : (
                "Yes"
              )}
            </Button>
            <Button
              variant="default"
              autoFocus
              onClick={() => setDeleteAlbumOpen(false)}
              disabled={deleteAlbumMutation.isPending}
            >
              No
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
