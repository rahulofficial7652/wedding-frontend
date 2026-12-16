"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { ClientPhotoResponseDTO } from "@/types/photo.types";

interface AlbumFolderStore {
  folders: string[];
  assignments: Record<string, string>;
}

const EMPTY_STORE: AlbumFolderStore = {
  folders: [],
  assignments: {},
};

function getStorageKey(albumId: string): string {
  return `lumiere_album_folders_${albumId}`;
}

function readStore(albumId: string): AlbumFolderStore {
  if (typeof window === "undefined" || !albumId) return EMPTY_STORE;
  try {
    const raw = window.localStorage.getItem(getStorageKey(albumId));
    if (!raw) return EMPTY_STORE;
    const parsed = JSON.parse(raw) as Partial<AlbumFolderStore>;
    return {
      folders: Array.isArray(parsed.folders)
        ? parsed.folders.filter((f): f is string => typeof f === "string")
        : [],
      assignments:
        parsed.assignments && typeof parsed.assignments === "object"
          ? parsed.assignments
          : {},
    };
  } catch {
    return EMPTY_STORE;
  }
}

function writeStore(albumId: string, store: AlbumFolderStore): void {
  if (typeof window === "undefined" || !albumId) return;
  try {
    window.localStorage.setItem(getStorageKey(albumId), JSON.stringify(store));
  } catch {
    // Ignore storage quota errors
  }
}

export function extractFolderFromRelativePath(
  relativePath: string | null | undefined
): string | null {
  if (!relativePath) return null;
  const normalized = relativePath.replace(/\\/g, "/").trim();
  const slashIndex = normalized.indexOf("/");
  if (slashIndex <= 0) return null;
  const folder = normalized.slice(0, slashIndex).trim();
  return folder.length > 0 ? folder : null;
}

export function useAlbumFolders(
  albumId: string,
  photos: ClientPhotoResponseDTO[] = []
) {
  const [store, setStore] = useState<AlbumFolderStore>(EMPTY_STORE);

  useEffect(() => {
    setStore(readStore(albumId));
  }, [albumId]);

  const persist = useCallback(
    (updater: (prev: AlbumFolderStore) => AlbumFolderStore) => {
      setStore((prev) => {
        const next = updater(prev);
        writeStore(albumId, next);
        return next;
      });
    },
    [albumId]
  );

  const derivedFolders = useMemo(() => {
    const seen = new Set(store.folders.map((f) => f.toLowerCase()));
    const combined = [...store.folders];

    for (const photo of photos) {
      const fromPath = extractFolderFromRelativePath(photo.relativePath);
      if (fromPath && !seen.has(fromPath.toLowerCase())) {
        seen.add(fromPath.toLowerCase());
        combined.push(fromPath);
      }
    }
    return combined;
  }, [photos, store.folders]);

  const getPhotoFolder = useCallback(
    (photo: ClientPhotoResponseDTO): string | null => {
      if (Object.prototype.hasOwnProperty.call(store.assignments, photo.id)) {
        const assigned = store.assignments[photo.id];
        return assigned && assigned.trim().length > 0 ? assigned : null;
      }
      return extractFolderFromRelativePath(photo.relativePath);
    },
    [store.assignments]
  );

  const createFolder = useCallback(
    (rawName: string): { ok: boolean; error?: string; name?: string } => {
      const name = rawName.trim();
      if (!name) {
        return { ok: false, error: "Folder name is required" };
      }
      if (name.length > 60) {
        return { ok: false, error: "Folder name must be under 60 characters" };
      }
      const exists = derivedFolders.some(
        (f) => f.toLowerCase() === name.toLowerCase()
      );
      if (exists) {
        return { ok: false, error: `Folder "${name}" already exists` };
      }
      persist((prev) => ({
        ...prev,
        folders: [...prev.folders, name],
      }));
      return { ok: true, name };
    },
    [derivedFolders, persist]
  );

  const deleteFolder = useCallback(
    (folderName: string) => {
      persist((prev) => {
        const nextAssignments: Record<string, string> = {};
        for (const [photoId, assigned] of Object.entries(prev.assignments)) {
          if (assigned.toLowerCase() !== folderName.toLowerCase()) {
            nextAssignments[photoId] = assigned;
          }
        }
        return {
          folders: prev.folders.filter(
            (f) => f.toLowerCase() !== folderName.toLowerCase()
          ),
          assignments: nextAssignments,
        };
      });
    },
    [persist]
  );

  const assignPhotosToFolder = useCallback(
    (photoIds: string[], folderName: string | null) => {
      if (photoIds.length === 0) return;
      persist((prev) => {
        const nextAssignments = { ...prev.assignments };
        for (const id of photoIds) {
          nextAssignments[id] = folderName ?? "";
        }
        const nextFolders =
          folderName &&
          !prev.folders.some((f) => f.toLowerCase() === folderName.toLowerCase())
            ? [...prev.folders, folderName]
            : prev.folders;
        return {
          folders: nextFolders,
          assignments: nextAssignments,
        };
      });
    },
    [persist]
  );

  const moveFolder = useCallback(
    (folderName: string, direction: "left" | "right") => {
      persist((prev) => {
        const list = [...derivedFolders];
        const idx = list.findIndex(
          (f) => f.toLowerCase() === folderName.toLowerCase()
        );
        if (idx === -1) return prev;
        const targetIdx = direction === "left" ? idx - 1 : idx + 1;
        if (targetIdx < 0 || targetIdx >= list.length) return prev;
        const currentItem = list[idx];
        const swapItem = list[targetIdx];
        if (!currentItem || !swapItem) return prev;
        list[idx] = swapItem;
        list[targetIdx] = currentItem;
        return {
          ...prev,
          folders: list,
        };
      });
    },
    [derivedFolders, persist]
  );

  const reorderFolders = useCallback(
    (fromFolder: string, toFolder: string) => {
      if (fromFolder.toLowerCase() === toFolder.toLowerCase()) return;
      persist((prev) => {
        const list = [...derivedFolders];
        const fromIdx = list.findIndex(
          (f) => f.toLowerCase() === fromFolder.toLowerCase()
        );
        const toIdx = list.findIndex(
          (f) => f.toLowerCase() === toFolder.toLowerCase()
        );
        if (fromIdx === -1 || toIdx === -1) return prev;
        const [moved] = list.splice(fromIdx, 1);
        if (!moved) return prev;
        list.splice(toIdx, 0, moved);
        return {
          ...prev,
          folders: list,
        };
      });
    },
    [derivedFolders, persist]
  );

  return {
    folders: derivedFolders,
    getPhotoFolder,
    createFolder,
    deleteFolder,
    assignPhotosToFolder,
    moveFolder,
    reorderFolders,
  };
}
