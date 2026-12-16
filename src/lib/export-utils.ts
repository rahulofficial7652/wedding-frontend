import type { SelectedPhotoExportDTO } from "@/types/photo.types";

export interface FsFileHandle {
  kind: "file";
  name: string;
  getFile: () => Promise<File>;
}

export interface FsWritableFileStream extends WritableStream {
  close: () => Promise<void>;
}

export interface FsWritableFileHandle extends FsFileHandle {
  createWritable: () => Promise<FsWritableFileStream>;
}

export interface FsDirectoryHandle {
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

export type WindowWithDirectoryPicker = Window & {
  showDirectoryPicker?: (options?: {
    mode?: "read" | "readwrite";
  }) => Promise<FsDirectoryHandle>;
};

export function sanitizeFolderName(raw: string): string {
  return raw.replace(/[<>:"/\\|?*]/g, "_").trim();
}

export function resolveItemFolderName(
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

export function stripExtension(filename: string): string {
  const lastDot = filename.lastIndexOf(".");
  return lastDot > 0 ? filename.slice(0, lastDot) : filename;
}

export function resolveBaseName(item: SelectedPhotoExportDTO): string {
  const raw = item.baseName?.trim() || stripExtension(item.originalFileName);
  return raw.replace(/[\r\n]+/g, " ").trim();
}

export function escapeCsvCell(value: string | null | undefined): string {
  const str = value ?? "";
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function sanitizeFileSlug(title: string): string {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug || "album";
}

export async function collectMatchingFiles(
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
