"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { getErrorMessage } from "@/lib/api-client";
import { idbGetAlbumPhotos } from "@/lib/local-photo-db";
import { albumService } from "@/services/album.service";
import type {
  AlbumRequestDTO,
  AlbumResponseDTO,
  ShareResponseDTO,
  ShareSettingsRequestDTO,
} from "@/types/album.types";

export const albumKeys = {
  all: ["albums"] as const,
  list: () => [...albumKeys.all, "list"] as const,
  detail: (albumId: string) => [...albumKeys.all, "detail", albumId] as const,
  publicShare: (token: string) => ["public-share", token] as const,
};

const LOCAL_ALBUMS_STORAGE_KEY = "lumiere_local_albums";

function readLocalAlbums(): AlbumResponseDTO[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(LOCAL_ALBUMS_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as AlbumResponseDTO[]) : [];
  } catch {
    return [];
  }
}

function writeLocalAlbums(albums: AlbumResponseDTO[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LOCAL_ALBUMS_STORAGE_KEY, JSON.stringify(albums));
  } catch {
    // Ignore storage quota errors
  }
}

export function useAlbums() {
  return useQuery({
    queryKey: albumKeys.list(),
    // TEMPORARY: Server call commented out to disconnect from backend.
    // queryFn: () => albumService.getAllAlbums(),
    queryFn: async () => readLocalAlbums(),
  });
}

export function useAlbum(albumId: string) {
  return useQuery({
    queryKey: albumKeys.detail(albumId),
    // TEMPORARY: Server call commented out to read locally persisted album.
    // queryFn: () => albumService.getAlbumById(albumId),
    queryFn: async () => {
      const found = readLocalAlbums().find((a) => a.id === albumId);
      if (!found) {
        throw new Error("Album not found");
      }
      return found;
    },
    enabled: Boolean(albumId),
  });
}

export function useCreateAlbum() {
  const queryClient = useQueryClient();

  return useMutation({
    // TEMPORARY: Server call commented out to allow creating albums locally without backend.
    // mutationFn: (payload: AlbumRequestDTO) => albumService.createAlbum(payload),
    mutationFn: async (payload: AlbumRequestDTO): Promise<AlbumResponseDTO> => {
      const created: AlbumResponseDTO = {
        id: `local-${Date.now()}`,
        title: payload.title,
        shareEnabled: false,
        shareToken: null,
        viewCount: 0,
        createdAt: new Date().toISOString(),
        maxSelectionLimit: payload.maxSelectionLimit ?? null,
        selectionSubmitted: false,
        totalPhotos: 0,
        selectedCount: 0,
      };
      writeLocalAlbums([created, ...readLocalAlbums()]);
      return created;
    },
    onSuccess: (created) => {
      queryClient.setQueryData<AlbumResponseDTO[]>(albumKeys.list(), (old) =>
        old ? [created, ...old] : [created]
      );
      toast.success(`Album "${created.title}" created! 💕✨`);
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("album-created-boom"));
      }
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, "Failed to create album"));
    },
  });
}

export function useUpdateAlbum(albumId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    // TEMPORARY: Server call commented out to update locally persisted album.
    // mutationFn: (payload: AlbumRequestDTO) =>
    //   albumService.updateAlbum(albumId, payload),
    mutationFn: async (payload: AlbumRequestDTO): Promise<AlbumResponseDTO> => {
      const existing = readLocalAlbums();
      let updatedAlbum: AlbumResponseDTO | null = null;
      const next = existing.map((item) => {
        if (item.id !== albumId) return item;
        updatedAlbum = {
          ...item,
          title: payload.title,
          maxSelectionLimit: payload.maxSelectionLimit ?? item.maxSelectionLimit,
        };
        return updatedAlbum;
      });
      writeLocalAlbums(next);
      if (!updatedAlbum) throw new Error("Album not found");
      return updatedAlbum;
    },
    onSuccess: (updated) => {
      queryClient.setQueryData<AlbumResponseDTO>(
        albumKeys.detail(albumId),
        updated
      );
      queryClient.setQueryData<AlbumResponseDTO[]>(albumKeys.list(), (old) =>
        old ? old.map((item) => (item.id === updated.id ? updated : item)) : old
      );
      toast.success("Album title updated");
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, "Failed to update album"));
    },
  });
}

export function useDeleteAlbum() {
  const queryClient = useQueryClient();

  return useMutation({
    // TEMPORARY: Server call commented out to delete from localStorage.
    // mutationFn: (albumId: string) => albumService.deleteAlbum(albumId),
    mutationFn: async (albumId: string) => {
      writeLocalAlbums(readLocalAlbums().filter((item) => item.id !== albumId));
    },
    onMutate: async (albumId) => {
      await queryClient.cancelQueries({ queryKey: albumKeys.list() });
      const previous = queryClient.getQueryData<AlbumResponseDTO[]>(
        albumKeys.list()
      );
      queryClient.setQueryData<AlbumResponseDTO[]>(albumKeys.list(), (old) =>
        old ? old.filter((album) => album.id !== albumId) : old
      );
      return { previous };
    },
    onSuccess: (_data, albumId) => {
      queryClient.removeQueries({ queryKey: albumKeys.detail(albumId) });
      toast.success("Album deleted");
    },
    onError: (error, _albumId, context) => {
      if (context?.previous) {
        queryClient.setQueryData(albumKeys.list(), context.previous);
      }
      toast.error(getErrorMessage(error, "Failed to delete album"));
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: albumKeys.list() });
    },
  });
}

function updateLocalAlbumRecord(
  albumId: string,
  updater: (album: AlbumResponseDTO) => AlbumResponseDTO
): AlbumResponseDTO | null {
  const existing = readLocalAlbums();
  let updated: AlbumResponseDTO | null = null;
  const next = existing.map((item) => {
    if (item.id !== albumId) return item;
    updated = updater(item);
    return updated;
  });
  if (updated) {
    writeLocalAlbums(next);
  }
  return updated;
}

function toShareResponse(album: AlbumResponseDTO): ShareResponseDTO {
  const expiryDays = album.expiryDays ?? 7;
  const expiresAt = new Date(
    Date.now() + expiryDays * 24 * 60 * 60 * 1000
  ).toISOString();
  return {
    id: album.id,
    title: album.title,
    shareToken: album.shareToken,
    shareEnabled: album.shareEnabled,
    expiryDays,
    allowDownload: album.allowDownload ?? true,
    allowSelection: album.allowSelection ?? true,
    viewCount: album.viewCount ?? 0,
    expiresAt,
    maxSelectionLimit: album.maxSelectionLimit ?? null,
    selectedCount: album.selectedCount ?? 0,
    totalPhotos: album.totalPhotos ?? 0,
    selectionSubmitted: album.selectionSubmitted ?? false,
  };
}

export function useGenerateShareLink(albumId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    // TEMPORARY: Server call commented out to update share settings & maxSelectionLimit locally.
    // mutationFn: (payload?: ShareSettingsRequestDTO) =>
    //   albumService.generateShareLink(albumId, payload),
    mutationFn: async (
      payload?: ShareSettingsRequestDTO
    ): Promise<ShareResponseDTO> => {
      const updated = updateLocalAlbumRecord(albumId, (album) => ({
        ...album,
        shareEnabled: true,
        shareToken:
          album.shareToken ??
          `share-${albumId}-${Math.random().toString(36).slice(2, 8)}`,
        expiryDays: payload?.expiryDays ?? album.expiryDays ?? 7,
        allowDownload: payload?.allowDownload ?? album.allowDownload ?? true,
        allowSelection: payload?.allowSelection ?? album.allowSelection ?? true,
        maxSelectionLimit:
          payload && "maxSelectionLimit" in payload
            ? payload.maxSelectionLimit ?? null
            : album.maxSelectionLimit ?? null,
      }));
      if (!updated) throw new Error("Album not found");
      return toShareResponse(updated);
    },
    onSuccess: (share) => {
      queryClient.setQueryData<AlbumResponseDTO>(
        albumKeys.detail(albumId),
        (old) =>
          old
            ? {
                ...old,
                shareEnabled: share.shareEnabled,
                shareToken: share.shareToken,
                viewCount: share.viewCount,
                expiryDays: share.expiryDays,
                allowDownload: share.allowDownload,
                allowSelection: share.allowSelection,
                maxSelectionLimit: share.maxSelectionLimit,
                selectionSubmitted: share.selectionSubmitted,
              }
            : old
      );
      if (share.shareToken) {
        void queryClient.invalidateQueries({
          queryKey: albumKeys.publicShare(share.shareToken),
        });
      }
      void queryClient.invalidateQueries({ queryKey: albumKeys.list() });
      toast.success("Share link updated");
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, "Failed to update share settings"));
    },
  });
}

export function useDisableShare(albumId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    // TEMPORARY: Server call commented out to disable sharing locally.
    // mutationFn: () => albumService.disableShare(albumId),
    mutationFn: async () => {
      updateLocalAlbumRecord(albumId, (album) => ({
        ...album,
        shareEnabled: false,
      }));
    },
    onSuccess: () => {
      queryClient.setQueryData<AlbumResponseDTO>(
        albumKeys.detail(albumId),
        (old) => (old ? { ...old, shareEnabled: false } : old)
      );
      void queryClient.invalidateQueries({ queryKey: albumKeys.list() });
      toast.success("Public sharing disabled");
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, "Failed to disable sharing"));
    },
  });
}

export function useRegenerateShareToken(albumId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    // TEMPORARY: Server call commented out to regenerate share token locally.
    // mutationFn: () => albumService.regenerateShareToken(albumId),
    mutationFn: async (): Promise<ShareResponseDTO> => {
      const updated = updateLocalAlbumRecord(albumId, (album) => ({
        ...album,
        shareEnabled: true,
        shareToken: `share-${albumId}-${Math.random().toString(36).slice(2, 8)}`,
      }));
      if (!updated) throw new Error("Album not found");
      return toShareResponse(updated);
    },
    onSuccess: (share) => {
      queryClient.setQueryData<AlbumResponseDTO>(
        albumKeys.detail(albumId),
        (old) =>
          old
            ? {
                ...old,
                shareEnabled: share.shareEnabled,
                shareToken: share.shareToken,
              }
            : old
      );
      void queryClient.invalidateQueries({ queryKey: albumKeys.list() });
      toast.success("New share link generated");
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, "Failed to regenerate share link"));
    },
  });
}

export function usePublicSharedAlbum(token: string) {
  return useQuery({
    queryKey: albumKeys.publicShare(token),
    // TEMPORARY: Server call commented out to resolve shared album from localStorage.
    // queryFn: () => albumService.getPublicSharedAlbum(token),
    queryFn: async (): Promise<ShareResponseDTO> => {
      const match = readLocalAlbums().find(
        (album) => album.shareToken === token && album.shareEnabled
      );
      if (!match) {
        throw new Error("Shared gallery not found or link disabled");
      }
      return toShareResponse(match);
    },
    enabled: Boolean(token),
    staleTime: 30 * 1000,
  });
}

export function useSubmitPublicSelection(token: string) {
  const queryClient = useQueryClient();

  return useMutation({
    // TEMPORARY: Server call commented out to submit public selection locally.
    // mutationFn: () => albumService.submitPublicSelection(token),
    mutationFn: async (): Promise<ShareResponseDTO | void> => {
      const match = readLocalAlbums().find((a) => a.shareToken === token);
      if (!match) return;

      // Client Final Submit does NOT deduct credits yet — credits are deducted when Admin clicks Accept.
      let selectedCount = match.selectedCount ?? 0;
      const idbPhotos = await idbGetAlbumPhotos(match.id);
      if (idbPhotos && idbPhotos.length > 0) {
        selectedCount = idbPhotos.filter(
          (p) => p.selectionState === "SELECT"
        ).length;
      } else if (typeof window !== "undefined") {
        try {
          const raw = window.localStorage.getItem(
            `lumiere_local_photos_${match.id}`
          );
          if (raw) {
            const parsed = JSON.parse(raw) as Array<{ selectionState?: string }>;
            selectedCount = parsed.filter(
              (p) => p.selectionState === "SELECT"
            ).length;
          }
        } catch {
          // Fallback to match.selectedCount
        }
      }

      const updated = updateLocalAlbumRecord(match.id, (album) => ({
        ...album,
        selectedCount,
        selectionSubmitted: true,
      }));
      return updated ? toShareResponse(updated) : undefined;
    },
    onSuccess: (data) => {
      queryClient.setQueryData<ShareResponseDTO>(
        albumKeys.publicShare(token),
        (old) => {
          if (
            data &&
            typeof data === "object" &&
            "shareToken" in data &&
            "title" in data
          ) {
            return data;
          }
          return old ? { ...old, selectionSubmitted: true } : old;
        }
      );
      void queryClient.invalidateQueries({
        queryKey: albumKeys.publicShare(token),
      });
      void queryClient.invalidateQueries({ queryKey: albumKeys.list() });
      toast.success("Final selection submitted! Your photographer has been notified.");
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, "Failed to submit selection"));
    },
  });
}

export function useReopenSelection(albumId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    // TEMPORARY: Server call commented out to reopen selection locally.
    // mutationFn: () => albumService.reopenSelection(albumId),
    mutationFn: async () => {
      updateLocalAlbumRecord(albumId, (album) => ({
        ...album,
        selectionSubmitted: false,
      }));
    },
    onSuccess: () => {
      queryClient.setQueryData<AlbumResponseDTO>(
        albumKeys.detail(albumId),
        (old) => (old ? { ...old, selectionSubmitted: false } : old)
      );
      void queryClient.invalidateQueries({ queryKey: albumKeys.detail(albumId) });
      void queryClient.invalidateQueries({ queryKey: albumKeys.list() });
      toast.success("Selection reopened for client editing");
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, "Failed to reopen selection"));
    },
  });
}
