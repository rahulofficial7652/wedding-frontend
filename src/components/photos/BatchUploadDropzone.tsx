"use client";

import { FolderUp, ImagePlus, UploadCloud } from "lucide-react";
import {
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
} from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface BatchUploadDropzoneProps {
  onFilesSelected: (files: File[]) => void;
  disabled?: boolean;
}

export function BatchUploadDropzone({
  onFilesSelected,
  disabled = false,
}: BatchUploadDropzoneProps) {
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const folderInputRef = useRef<HTMLInputElement | null>(null);

  const handleFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList);
    onFilesSelected(files);
  };

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    if (!disabled) {
      setIsDragging(true);
    }
  };

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragging(false);
    if (disabled) return;
    handleFiles(event.dataTransfer.files);
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    handleFiles(event.target.files);
    event.target.value = "";
  };

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={cn(
        "relative flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-10 text-center transition-all duration-200",
        isDragging
          ? "scale-[1.005] border-rose-400 bg-rose-50/75 shadow-md dark:bg-rose-950/30"
          : "border-rose-200/80 bg-gradient-to-br from-rose-50/45 via-white/85 to-amber-50/45 hover:border-rose-300 dark:border-stone-700 dark:from-zinc-900/75 dark:via-zinc-900/60 dark:to-zinc-950/75",
        disabled && "pointer-events-none opacity-60"
      )}
    >
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 shadow-xs ring-1 ring-rose-200/80 dark:bg-rose-950/50 dark:text-rose-300 dark:ring-rose-800/60">
        <UploadCloud className="h-5 w-5" />
      </div>

      <h3 className="text-sm font-semibold text-foreground">
        Drop wedding photos here to upload in batch
      </h3>
      <p className="mt-1 max-w-md text-xs leading-relaxed text-muted-foreground">
        Supports 100+ high-resolution JPG, PNG, or WebP files at once.
        Thumbnails are automatically optimized in your browser and streamed
        directly to cloud storage.
      </p>

      <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
        <Button
          type="button"
          size="sm"
          className="rounded-full px-4 shadow-xs"
          disabled={disabled}
          onClick={() => fileInputRef.current?.click()}
        >
          <ImagePlus className="h-4 w-4" />
          Select photos
        </Button>

        <Button
          type="button"
          size="sm"
          variant="outline"
          className="rounded-full px-4"
          disabled={disabled}
          onClick={() => folderInputRef.current?.click()}
        >
          <FolderUp className="h-4 w-4" />
          Select folder
        </Button>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept="image/jpeg,image/jpg,image/png,image/webp"
        onChange={handleFileChange}
        className="hidden"
      />

      <input
        ref={folderInputRef}
        type="file"
        multiple
        accept="image/jpeg,image/jpg,image/png,image/webp"
        onChange={handleFileChange}
        className="hidden"
        {...({ webkitdirectory: "" } as Record<string, string>)}
      />
    </div>
  );
}
