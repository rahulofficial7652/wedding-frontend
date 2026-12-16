"use client";

import {
  CheckCircle2,
  Copy,
  FileSpreadsheet,
  FolderInput,
  FolderOutput,
  FolderSync,
  Loader2,
} from "lucide-react";
import { type ReactNode, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { readLocalPhotos } from "@/hooks/usePhotos";
import { getErrorMessage } from "@/lib/api-client";
import { photoService } from "@/services/photo.service";
import type { SelectedPhotoExportDTO } from "@/types/photo.types";

interface FsFileHandle {
  kind: "file";
  name: string;
  getFile: () => Promise<File>;
}

interface FsWritableFileStream extends WritableStream {
  close: () => Promise<void>;
}

interface FsWritableFileHandle extends FsFileHandle {
  createWritable: () => Promise<FsWritableFileStream>;
}

interface FsDirectoryHandle {
  kind: "directory";
  name: string;
  values: () => AsyncIterableIterator<FsFileHandle | FsDirectoryHandle>;
  getDirectoryHandle: (
    name: string,
    options?: { create?: boolean }
  ) => Promise<FsDirectoryHandle>;
  getFileHandle: (
    name: string,
    options?: { create?: boolean }
  ) => Promise<FsWritableFileHandle>;
}

type WindowWithDirectoryPicker = Window & {
  showDirectoryPicker?: (options?: {
    mode?: "read" | "readwrite";
  }) => Promise<FsDirectoryHandle>;
};

interface AlbumExportControlsProps {
  albumId: string;
  albumTitle: string;
  leadingActions?: ReactNode;
  getFolderName?: (photoId: string) => string | null;
}

function sanitizeFolderName(raw: string): string {
  return raw.replace(/[<>:"/\\|?*]/g, "_").trim();
}

function resolveItemFolderName(
  item: SelectedPhotoExportDTO,
  getFolderName?: (photoId: string) => string | null
): string | null {
  const customFolder = item.photoId
    ? getFolderName?.(item.photoId)?.trim()
    : null;
  if (customFolder) return sanitizeFolderName(customFolder);

  const rel = item.relativePath?.replace(/\\/g, "/").trim();
  if (!rel || !rel.includes("/")) return null;
  const parts = rel.split("/").filter(Boolean);
  if (parts.length <= 1) return null;
  return sanitizeFolderName(parts.slice(0, -1).join("_"));
}

function stripExtension(filename: string): string {
  const lastDot = filename.lastIndexOf(".");
  return lastDot > 0 ? filename.slice(0, lastDot) : filename;
}

function resolveBaseName(item: SelectedPhotoExportDTO): string {
  const raw = item.baseName?.trim() || stripExtension(item.originalFileName);
  return raw.replace(/[\r\n]+/g, " ").trim();
}

function escapeCsvCell(value: string | null | undefined): string {
  const str = value ?? "";
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function sanitizeFileSlug(title: string): string {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug || "album";
}

async function collectMatchingFiles(
  dirHandle: FsDirectoryHandle,
  targetBaseNames: Set<string>,
  results: Array<{ fileHandle: FsFileHandle; fileName: string }>
): Promise<void> {
  for await (const entry of dirHandle.values()) {
    if (entry.kind === "directory") {
      await collectMatchingFiles(entry, targetBaseNames, results);
    } else if (entry.kind === "file") {
      const normalizedBase = stripExtension(entry.name).trim().toLowerCase();
      if (targetBaseNames.has(normalizedBase)) {
        results.push({ fileHandle: entry, fileName: entry.name });
      }
    }
  }
}

export function AlbumExportControls({
  albumId,
  albumTitle,
  leadingActions,
  getFolderName,
}: AlbumExportControlsProps) {
  const [loadingAction, setLoadingAction] = useState<
    "lightroom" | "autocopy" | "csv" | null
  >(null);
  const [downloadAnimating, setDownloadAnimating] = useState(false);

  // Auto-Copy on PC modal state
  const [autoCopyOpen, setAutoCopyOpen] = useState(false);
  const [exportItems, setExportItems] = useState<SelectedPhotoExportDTO[]>([]);
  const [sourceDir, setSourceDir] = useState<FsDirectoryHandle | null>(null);
  const [destDir, setDestDir] = useState<FsDirectoryHandle | null>(null);
  const [copyPhase, setCopyPhase] = useState<
    "idle" | "scanning" | "copying" | "done"
  >("idle");
  const [copyCurrent, setCopyCurrent] = useState(0);
  const [copyTotal, setCopyTotal] = useState(0);
  const [copySummary, setCopySummary] = useState<string | null>(null);

  const fetchExportData = async (): Promise<SelectedPhotoExportDTO[] | null> => {
    // TEMPORARY: Server call commented out to export locally selected photos offline.
    // const items = await photoService.getSelectedPhotosExport(albumId);
    const items: SelectedPhotoExportDTO[] = readLocalPhotos(albumId)
      .filter((photo) => photo.selectionState === "SELECT")
      .map((photo) => ({
        photoId: photo.id,
        id: photo.id,
        baseName: stripExtension(photo.originalFileName),
        originalFileName: photo.originalFileName,
        relativePath: photo.relativePath,
        folderPath: getFolderName?.(photo.id) ?? photo.relativePath,
        clientComment: photo.clientComment,
      }));
    if (items.length === 0) {
      toast.info("No selected photos to export yet.");
      return null;
    }
    return items;
  };

  const handleCopyForLightroom = async () => {
    setLoadingAction("lightroom");
    try {
      const items = await fetchExportData();
      if (!items) return;

      const joined = items
        .map(resolveBaseName)
        .filter((name) => name.length > 0)
        .join(", ");

      if (!joined) {
        toast.info("No filenames available to copy.");
        return;
      }

      await navigator.clipboard.writeText(joined);
      toast.success(
        "Copied! Paste in Lightroom Classic Library Filter (Text -> Filename -> Contains)"
      );
    } catch (error) {
      toast.error(
        getErrorMessage(error, "Failed to copy selected filenames for Lightroom")
      );
    } finally {
      setLoadingAction(null);
    }
  };

  const handleDownloadCsv = async () => {
    setLoadingAction("csv");
    try {
      const items = await fetchExportData();
      if (!items) return;

      const header = ["Original Filename", "Folder Path", "Client Comment"]
        .map(escapeCsvCell)
        .join(",");

      const rows = items.map((item) => {
        const folderPath = item.folderPath ?? item.relativePath ?? "";
        return [
          escapeCsvCell(item.originalFileName),
          escapeCsvCell(folderPath),
          escapeCsvCell(item.clientComment),
        ].join(",");
      });

      const csvContent = `\uFEFF${[header, ...rows].join("\r\n")}`;
      const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `${sanitizeFileSlug(albumTitle)}-selected-photos.csv`;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      URL.revokeObjectURL(url);

      toast.success(`Downloaded CSV for ${items.length} selected photos`);
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to export CSV"));
    } finally {
      setLoadingAction(null);
    }
  };

  const handleOpenAutoCopy = async () => {
    if (
      typeof window === "undefined" ||
      !("showDirectoryPicker" in window)
    ) {
      toast.error(
        "Auto-Copy on PC requires Chrome or Edge desktop. Please switch to Chrome or Edge."
      );
      return;
    }

    setDownloadAnimating(true);
    window.setTimeout(() => setDownloadAnimating(false), 1200);
    setLoadingAction("autocopy");
    try {
      const items = await fetchExportData();
      if (!items) return;

      setExportItems(items);
      setSourceDir(null);
      setDestDir(null);
      setCopyPhase("idle");
      setCopyCurrent(0);
      setCopyTotal(0);
      setCopySummary(null);
      setAutoCopyOpen(true);
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to load selected photos"));
    } finally {
      setLoadingAction(null);
    }
  };

  const handlePickSource = async () => {
    const picker = (window as WindowWithDirectoryPicker).showDirectoryPicker;
    if (!picker) return;
    try {
      const handle = await picker({ mode: "read" });
      setSourceDir(handle);
      setCopyPhase("idle");
      setCopySummary(null);
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      toast.error(getErrorMessage(error, "Could not open source folder"));
    }
  };

  const handlePickDestination = async () => {
    const picker = (window as WindowWithDirectoryPicker).showDirectoryPicker;
    if (!picker) return;
    try {
      const handle = await picker({ mode: "readwrite" });
      setDestDir(handle);
      setCopyPhase("idle");
      setCopySummary(null);
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      toast.error(getErrorMessage(error, "Could not open destination folder"));
    }
  };

  const handleStartAutoCopy = async () => {
    if (!sourceDir || !destDir || exportItems.length === 0) return;

    const folderByBaseName = new Map<string, string>();
    for (const item of exportItems) {
      const base = resolveBaseName(item).toLowerCase();
      if (!base) continue;
      const folderName = resolveItemFolderName(item, getFolderName);
      if (folderName) {
        folderByBaseName.set(base, folderName);
      }
    }

    const targetBaseNames = new Set(
      exportItems
        .map((item) => resolveBaseName(item).toLowerCase())
        .filter((name) => name.length > 0)
    );

    setCopyPhase("scanning");
    setCopyCurrent(0);
    setCopyTotal(0);
    setCopySummary(null);

    try {
      const matched: Array<{ fileHandle: FsFileHandle; fileName: string }> = [];
      await collectMatchingFiles(sourceDir, targetBaseNames, matched);

      if (matched.length === 0) {
        setCopyPhase("done");
        setCopySummary("Copied 0 files (no matching files found in source folder).");
        toast.warning("No matching files found in the selected source folder.");
        return;
      }

      setCopyPhase("copying");
      setCopyTotal(matched.length);

      // Create sub-folders ONLY when at least one matched file belongs to them (skips empty folders).
      const folderHandles = new Map<string, FsDirectoryHandle>();
      const getTargetDir = async (folderName: string | null) => {
        if (!folderName) return destDir;
        const cached = folderHandles.get(folderName);
        if (cached) return cached;
        const created = await destDir.getDirectoryHandle(folderName, {
          create: true,
        });
        folderHandles.set(folderName, created);
        return created;
      };

      let copiedCount = 0;
      for (let i = 0; i < matched.length; i += 1) {
        const entry = matched[i];
        if (!entry) continue;

        setCopyCurrent(i + 1);
        const file = await entry.fileHandle.getFile();
        const base = stripExtension(entry.fileName).trim().toLowerCase();
        const folderName = folderByBaseName.get(base) ?? null;
        const targetDir = await getTargetDir(folderName);
        const destFileHandle = await targetDir.getFileHandle(entry.fileName, {
          create: true,
        });
        const writable = await destFileHandle.createWritable();
        await file.stream().pipeTo(writable);
        copiedCount += 1;
      }

      const summary = `Copied ${copiedCount} files`;
      setCopyPhase("done");
      setCopySummary(summary);
      toast.success(summary);
    } catch (error) {
      setCopyPhase("idle");
      toast.error(getErrorMessage(error, "Auto-copy failed while copying files"));
    }
  };

  const progressPercent =
    copyTotal > 0 ? Math.round((copyCurrent / copyTotal) * 100) : 0;

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        {leadingActions}

        <Button
          type="button"
          variant="outline"
          size="sm"
          data-tour="album-download"
          className="relative overflow-hidden"
          disabled={loadingAction !== null}
          onClick={() => void handleOpenAutoCopy()}
        >
          {downloadAnimating ||
          loadingAction === "autocopy" ||
          copyPhase === "scanning" ||
          copyPhase === "copying" ? (
            <span
              aria-hidden="true"
              className="animate-download-sweep pointer-events-none absolute inset-0 bg-gradient-to-r from-transparent via-rose-400/35 to-transparent"
            />
          ) : null}
          {loadingAction === "autocopy" ? (
            <Loader2 className="relative h-3.5 w-3.5 animate-spin" />
          ) : (
            <FolderSync className="relative h-3.5 w-3.5" />
          )}
          <span className="relative">Download</span>
        </Button>

        {/* TEMPORARY: Copy for Lightroom and Download CSV commented out so only Download shows here. */}
        {/*
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={loadingAction !== null}
          onClick={() => void handleCopyForLightroom()}
        >
          {loadingAction === "lightroom" ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Copy className="h-3.5 w-3.5" />
          )}
          Copy for Lightroom
        </Button>

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={loadingAction !== null}
          onClick={() => void handleDownloadCsv()}
        >
          {loadingAction === "csv" ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <FileSpreadsheet className="h-3.5 w-3.5" />
          )}
          Download CSV
        </Button>
        */}
      </div>

      <Dialog
        open={autoCopyOpen}
        onOpenChange={(open) => {
          if (copyPhase === "scanning" || copyPhase === "copying") return;
          setAutoCopyOpen(open);
        }}
      >
        <DialogContent className="sm:max-w-4xl p-6 sm:p-8">
          <DialogHeader>
            <DialogTitle className="font-sans text-2xl font-bold sm:text-3xl">
              Download Selected Photos
            </DialogTitle>
            <DialogDescription className="text-sm">
              Follow these 3 simple steps to save all{" "}
              <strong className="text-foreground">{exportItems.length}</strong>{" "}
              selected photos cleanly into your computer folders.
            </DialogDescription>
          </DialogHeader>

          {/* Animated Visual Instruction Flow */}
          <div className="grid grid-cols-1 gap-3 rounded-2xl border border-rose-200/70 bg-gradient-to-r from-rose-50/70 via-secondary/40 to-emerald-50/60 p-4 sm:grid-cols-3 dark:border-border dark:from-card dark:via-secondary/25 dark:to-emerald-950/20">
            <div className="group flex items-center gap-3 rounded-xl bg-background/80 p-3 shadow-xs backdrop-blur-xs transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-600 animate-float-gentle dark:bg-rose-900/50 dark:text-rose-300">
                <FolderInput className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-foreground">
                  Step 1 • Pick Source
                </p>
                <p className="text-[11px] leading-snug text-muted-foreground">
                  Choose the folder where original photos live on your PC.
                </p>
              </div>
            </div>

            <div className="group flex items-center gap-3 rounded-xl bg-background/80 p-3 shadow-xs backdrop-blur-xs transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md">
              <span
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-600 animate-float-gentle dark:bg-amber-900/50 dark:text-amber-300"
                style={{ animationDelay: "0.4s" }}
              >
                <FolderOutput className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-foreground">
                  Step 2 • Pick Save Folder
                </p>
                <p className="text-[11px] leading-snug text-muted-foreground">
                  Choose where you want the selected photos copied.
                </p>
              </div>
            </div>

            <div className="group flex items-center gap-3 rounded-xl bg-background/80 p-3 shadow-xs backdrop-blur-xs transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md">
              <span
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600 animate-float-gentle dark:bg-emerald-900/50 dark:text-emerald-300"
                style={{ animationDelay: "0.8s" }}
              >
                <FolderSync className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-foreground">
                  Step 3 • Start Download
                </p>
                <p className="text-[11px] leading-snug text-muted-foreground">
                  Only selected photos & non-empty folders are saved.
                </p>
              </div>
            </div>
          </div>

          {/* Animated 3-Step Visual Guide */}
          <div className="flex items-center justify-between gap-2 rounded-xl border border-border/70 bg-secondary/40 px-4 py-3 text-xs">
            <div className="flex items-center gap-2">
              <span
                className={`flex h-6 w-6 items-center justify-center rounded-full font-semibold transition-all duration-300 ${
                  sourceDir
                    ? "bg-emerald-600 text-white shadow-sm"
                    : "animate-pulse bg-primary text-primary-foreground"
                }`}
              >
                {sourceDir ? <CheckCircle2 className="h-3.5 w-3.5" /> : "1"}
              </span>
              <span
                className={`font-medium transition-colors ${
                  sourceDir
                    ? "text-emerald-700 dark:text-emerald-300"
                    : "text-foreground"
                }`}
              >
                Source Folder
              </span>
            </div>

            <div className="h-1 flex-1 overflow-hidden rounded-full bg-border">
              <div
                className={`h-full rounded-full bg-emerald-500 transition-all duration-500 ease-out ${
                  sourceDir ? "w-full" : "w-0"
                }`}
              />
            </div>

            <div className="flex items-center gap-2">
              <span
                className={`flex h-6 w-6 items-center justify-center rounded-full font-semibold transition-all duration-300 ${
                  destDir
                    ? "bg-emerald-600 text-white shadow-sm"
                    : sourceDir
                      ? "animate-pulse bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground"
                }`}
              >
                {destDir ? <CheckCircle2 className="h-3.5 w-3.5" /> : "2"}
              </span>
              <span
                className={`font-medium transition-colors ${
                  destDir
                    ? "text-emerald-700 dark:text-emerald-300"
                    : sourceDir
                      ? "text-foreground"
                      : "text-muted-foreground"
                }`}
              >
                Download Folder
              </span>
            </div>

            <div className="h-1 flex-1 overflow-hidden rounded-full bg-border">
              <div
                className={`h-full rounded-full bg-emerald-500 transition-all duration-500 ease-out ${
                  destDir ? "w-full" : "w-0"
                }`}
              />
            </div>

            <div className="flex items-center gap-2">
              <span
                className={`flex h-6 w-6 items-center justify-center rounded-full font-semibold transition-all duration-300 ${
                  copyPhase === "done"
                    ? "bg-emerald-600 text-white shadow-sm"
                    : sourceDir && destDir
                      ? "animate-pulse bg-emerald-600 text-white"
                      : "bg-muted text-muted-foreground"
                }`}
              >
                {copyPhase === "done" ? (
                  <CheckCircle2 className="h-3.5 w-3.5" />
                ) : (
                  "3"
                )}
              </span>
              <span
                className={`font-medium transition-colors ${
                  copyPhase === "done" || (sourceDir && destDir)
                    ? "text-emerald-700 dark:text-emerald-300"
                    : "text-muted-foreground"
                }`}
              >
                Download
              </span>
            </div>
          </div>

          <div className="space-y-4 py-1">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {/* Step 1: Source Folder Card (Turns Emerald Green when selected) */}
              <div
                className={`rounded-2xl border-2 p-5 transition-all duration-300 ${
                  sourceDir
                    ? "border-emerald-500 bg-emerald-50/90 shadow-sm dark:border-emerald-500/80 dark:bg-emerald-950/35"
                    : "border-border bg-secondary/35 hover:border-foreground/30"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p
                      className={`text-sm font-semibold ${
                        sourceDir
                          ? "text-emerald-800 dark:text-emerald-200"
                          : "text-foreground"
                      }`}
                    >
                      1. Source Folder
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      Where your original photos are stored
                    </p>
                  </div>
                  {sourceDir ? (
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white shadow-sm">
                      <CheckCircle2 className="h-4 w-4" />
                    </span>
                  ) : null}
                </div>

                <div
                  className={`mt-3 truncate rounded-lg px-3 py-2 text-xs font-medium ${
                    sourceDir
                      ? "bg-emerald-100/90 text-emerald-900 dark:bg-emerald-900/50 dark:text-emerald-100"
                      : "bg-background/70 text-muted-foreground"
                  }`}
                >
                  {sourceDir ? `✓ ${sourceDir.name}` : "No folder selected yet"}
                </div>

                <Button
                  type="button"
                  size="sm"
                  variant={sourceDir ? "outline" : "default"}
                  className={`mt-4 w-full transition-all ${
                    sourceDir
                      ? "border-emerald-400 text-emerald-800 hover:bg-emerald-100 dark:border-emerald-600 dark:text-emerald-200 dark:hover:bg-emerald-900/50"
                      : ""
                  }`}
                  disabled={copyPhase === "scanning" || copyPhase === "copying"}
                  onClick={() => void handlePickSource()}
                >
                  <FolderInput className="h-4 w-4" />
                  {sourceDir ? "Change Source Folder" : "Select Source Folder"}
                </Button>
              </div>

              {/* Step 2: Download / Destination Folder Card (Turns Emerald Green when selected) */}
              <div
                className={`rounded-2xl border-2 p-5 transition-all duration-300 ${
                  destDir
                    ? "border-emerald-500 bg-emerald-50/90 shadow-sm dark:border-emerald-500/80 dark:bg-emerald-950/35"
                    : sourceDir
                      ? "border-primary/40 bg-secondary/45 shadow-xs hover:border-primary/60"
                      : "border-border bg-secondary/35 hover:border-foreground/30"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p
                      className={`text-sm font-semibold ${
                        destDir
                          ? "text-emerald-800 dark:text-emerald-200"
                          : "text-foreground"
                      }`}
                    >
                      2. Download Folder
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      Where selected photos will be saved
                    </p>
                  </div>
                  {destDir ? (
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white shadow-sm">
                      <CheckCircle2 className="h-4 w-4" />
                    </span>
                  ) : null}
                </div>

                <div
                  className={`mt-3 truncate rounded-lg px-3 py-2 text-xs font-medium ${
                    destDir
                      ? "bg-emerald-100/90 text-emerald-900 dark:bg-emerald-900/50 dark:text-emerald-100"
                      : "bg-background/70 text-muted-foreground"
                  }`}
                >
                  {destDir ? `✓ ${destDir.name}` : "No folder selected yet"}
                </div>

                <Button
                  type="button"
                  size="sm"
                  variant={destDir ? "outline" : sourceDir ? "default" : "outline"}
                  className={`mt-4 w-full transition-all ${
                    destDir
                      ? "border-emerald-400 text-emerald-800 hover:bg-emerald-100 dark:border-emerald-600 dark:text-emerald-200 dark:hover:bg-emerald-900/50"
                      : ""
                  }`}
                  disabled={copyPhase === "scanning" || copyPhase === "copying"}
                  onClick={() => void handlePickDestination()}
                >
                  <FolderOutput className="h-4 w-4" />
                  {destDir ? "Change Download Folder" : "Select Download Folder"}
                </Button>
              </div>
            </div>

            {copyPhase === "scanning" ? (
              <div className="relative flex items-center gap-2.5 overflow-hidden rounded-xl border border-emerald-300/70 bg-emerald-50/70 px-4 py-3 text-xs font-medium text-emerald-800 dark:border-emerald-700/50 dark:bg-emerald-950/30 dark:text-emerald-200">
                <span
                  aria-hidden="true"
                  className="animate-download-sweep pointer-events-none absolute inset-0 bg-gradient-to-r from-transparent via-emerald-300/35 to-transparent"
                />
                <Loader2 className="relative h-4 w-4 animate-spin" />
                <span className="relative">
                  Finding your selected photos in the source folder...
                </span>
              </div>
            ) : null}

            {copyPhase === "copying" ? (
              <div className="space-y-2 rounded-xl border border-emerald-300/70 bg-emerald-50/70 px-4 py-3.5 dark:border-emerald-700/50 dark:bg-emerald-950/30">
                <div className="flex items-center justify-between text-xs font-semibold text-emerald-900 dark:text-emerald-100">
                  <span>
                    Downloading {copyCurrent} of {copyTotal} photos...
                  </span>
                  <span>{progressPercent}%</span>
                </div>
                <Progress value={progressPercent} className="h-2.5" />
              </div>
            ) : null}

            {copyPhase === "done" && copySummary ? (
              <div className="flex items-center gap-2.5 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-3.5 text-sm font-semibold text-emerald-800 dark:text-emerald-200">
                <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                <span>{copySummary} — Saved into your Download Folder!</span>
              </div>
            ) : null}
          </div>

          <DialogFooter className="gap-2 sm:gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={copyPhase === "scanning" || copyPhase === "copying"}
              onClick={() => setAutoCopyOpen(false)}
            >
              Close
            </Button>
            <Button
              type="button"
              className={`relative overflow-hidden transition-all ${
                sourceDir && destDir
                  ? "bg-emerald-600 text-white shadow-md hover:bg-emerald-700"
                  : ""
              }`}
              disabled={
                !sourceDir ||
                !destDir ||
                copyPhase === "scanning" ||
                copyPhase === "copying"
              }
              onClick={() => void handleStartAutoCopy()}
            >
              {copyPhase === "scanning" || copyPhase === "copying" ? (
                <>
                  <span
                    aria-hidden="true"
                    className="animate-download-sweep pointer-events-none absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent"
                  />
                  <Loader2 className="relative h-4 w-4 animate-spin" />
                  <span className="relative">Downloading...</span>
                </>
              ) : (
                <>
                  <FolderSync className="h-4 w-4" />
                  Start Download
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
