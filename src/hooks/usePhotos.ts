"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { toast } from "sonner";
import { albumKeys } from "@/hooks/useAlbums";
import { getErrorMessage } from "@/lib/api-client";
import {
  idbGetAlbumPhotos,
  idbSaveAlbumPhotos,
} from "@/lib/local-photo-db";
import { albumService } from "@/services/album.service";
import { photoService } from "@/services/photo.service";
import type { AlbumResponseDTO, ShareResponseDTO } from "@/types/album.types";
import { ApiError, type SpringPage } from "@/types/api.types";
import type {
  ClientPhotoResponseDTO,
  SelectionState,
} from "@/types/photo.types";

export const photoKeys = {
  all: ["photos"] as const,
  album: (albumId: string) => [...photoKeys.all, "album", albumId] as const,
  albumPage: (
    albumId: string,
    page: number,
    size: number,
    selectionState?: SelectionState
  ) =>
    [
      ...photoKeys.album(albumId),
      { page, size, selectionState: selectionState ?? "ALL" },
    ] as const,
  publicAlbum: (token: string) =>
    [...photoKeys.all, "public", token] as const,
  publicAlbumPage: (
    token: string,
    page: number,
    size: number,
    selectionState?: SelectionState
  ) =>
    [
      ...photoKeys.publicAlbum(token),
      { page, size, selectionState: selectionState ?? "ALL" },
    ] as const,
};

const LOCAL_PHOTOS_PREFIX = "lumiere_local_photos_";
const localPhotosMemory = new Map<string, ClientPhotoResponseDTO[]>();

export function readLocalPhotos(albumId: string): ClientPhotoResponseDTO[] {
  const mem = localPhotosMemory.get(albumId);
  if (mem) return mem;
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(`${LOCAL_PHOTOS_PREFIX}${albumId}`);
    const parsed = raw ? (JSON.parse(raw) as ClientPhotoResponseDTO[]) : [];
    if (parsed.length > 0) {
      localPhotosMemory.set(albumId, parsed);
    }
    return parsed;
  } catch {
    return [];
  }
}

export async function readLocalPhotosAsync(
  albumId: string
): Promise<ClientPhotoResponseDTO[]> {
  const mem = localPhotosMemory.get(albumId);
  if (mem && mem.length > 0) return mem;

  const fromIdb = await idbGetAlbumPhotos(albumId);
  if (fromIdb && fromIdb.length > 0) {
    localPhotosMemory.set(albumId, fromIdb);
    return fromIdb;
  }
  return readLocalPhotos(albumId);
}

function persistLocalPhotos(
  albumId: string,
  photos: ClientPhotoResponseDTO[]
): void {
  localPhotosMemory.set(albumId, photos);
  if (typeof window === "undefined") return;
  void idbSaveAlbumPhotos(albumId, photos);
  try {
    window.localStorage.setItem(
      `${LOCAL_PHOTOS_PREFIX}${albumId}`,
      JSON.stringify(photos)
    );
  } catch {
    // IndexedDB stores large photo sets even when localStorage 5MB quota is exceeded
  }
}

export function addLocalPhotos(
  albumId: string,
  newPhotos: ClientPhotoResponseDTO[]
): ClientPhotoResponseDTO[] {
  const updated = [...newPhotos, ...readLocalPhotos(albumId)];
  persistLocalPhotos(albumId, updated);
  if (typeof window !== "undefined") {
    try {
      const albumsRaw = window.localStorage.getItem("lumiere_local_albums");
      if (albumsRaw) {
        const albums = JSON.parse(albumsRaw) as AlbumResponseDTO[];
        const nextAlbums = albums.map((a) =>
          a.id === albumId ? { ...a, totalPhotos: updated.length } : a
        );
        window.localStorage.setItem(
          "lumiere_local_albums",
          JSON.stringify(nextAlbums)
        );
      }
    } catch {
      // Ignore album count sync error
    }
  }
  return updated;
}

export function updateLocalPhotoStatus(
  albumId: string,
  photoId: string,
  status: SelectionState,
  comment?: string | null
): ClientPhotoResponseDTO | null {
  let updatedItem: ClientPhotoResponseDTO | null = null;
  const updated = readLocalPhotos(albumId).map((p) => {
    if (p.id !== photoId) return p;
    updatedItem = {
      ...p,
      selectionState: status,
      clientComment: comment !== undefined ? comment : p.clientComment,
    };
    return updatedItem;
  });
  persistLocalPhotos(albumId, updated);
  if (typeof window !== "undefined") {
    try {
      const selectedCount = updated.filter(
        (p) => p.selectionState === "SELECT"
      ).length;
      const albumsRaw = window.localStorage.getItem("lumiere_local_albums");
      if (albumsRaw) {
        const albums = JSON.parse(albumsRaw) as AlbumResponseDTO[];
        const nextAlbums = albums.map((a) =>
          a.id === albumId ? { ...a, selectedCount } : a
        );
        window.localStorage.setItem(
          "lumiere_local_albums",
          JSON.stringify(nextAlbums)
        );
      }
    } catch {
      // Ignore album count sync error
    }
  }
  return updatedItem;
}

export function removeLocalPhotos(
  albumId: string,
  photoIds: string[]
): ClientPhotoResponseDTO[] {
  const removeSet = new Set(photoIds);
  const updated = readLocalPhotos(albumId).filter((p) => !removeSet.has(p.id));
  persistLocalPhotos(albumId, updated);
  if (typeof window !== "undefined") {
    try {
      const albumsRaw = window.localStorage.getItem("lumiere_local_albums");
      if (albumsRaw) {
        const albums = JSON.parse(albumsRaw) as AlbumResponseDTO[];
        const nextAlbums = albums.map((a) =>
          a.id === albumId ? { ...a, totalPhotos: updated.length } : a
        );
        window.localStorage.setItem(
          "lumiere_local_albums",
          JSON.stringify(nextAlbums)
        );
      }
    } catch {
      // Ignore album count sync error
    }
  }
  return updated;
}

function findLocalAlbumByShareToken(token: string): AlbumResponseDTO | null {
  if (typeof window === "undefined" || !token) return null;
  try {
    const raw = window.localStorage.getItem("lumiere_local_albums");
    if (!raw) return null;
    const albums = JSON.parse(raw) as AlbumResponseDTO[];
    return albums.find((a) => a.shareToken === token) ?? null;
  } catch {
    return null;
  }
}

async function buildLocalPhotoPage(
  albumId: string,
  page: number,
  size: number,
  selectionState?: SelectionState
): Promise<SpringPage<ClientPhotoResponseDTO>> {
  const all = await readLocalPhotosAsync(albumId);
  const filtered = selectionState
    ? all.filter((p) => p.selectionState === selectionState)
    : all;
  // When loading full gallery (size >= 100 on page 0), return ALL photos on one single continuous page
  const loadAllOnSinglePage = page === 0 && size >= 100;
  const start = loadAllOnSinglePage ? 0 : page * size;
  const content = loadAllOnSinglePage ? filtered : filtered.slice(start, start + size);
  const totalElements = filtered.length;
  const totalPages = loadAllOnSinglePage
    ? 1
    : Math.max(1, Math.ceil(totalElements / size));
  return {
    content,
    totalElements,
    totalPages,
    size: loadAllOnSinglePage ? Math.max(size, totalElements) : size,
    number: page,
    numberOfElements: content.length,
    first: page === 0,
    last: loadAllOnSinglePage || page >= totalPages - 1,
    empty: content.length === 0,
  };
}

export function useAlbumPhotos(
  albumId: string,
  page: number,
  size = 50,
  selectionState?: SelectionState
) {
  return useQuery({
    queryKey: photoKeys.albumPage(albumId, page, size, selectionState),
    // TEMPORARY: Server call commented out to read locally uploaded photos.
    // queryFn: () =>
    //   photoService.getAlbumPhotos(albumId, { page, size, selectionState }),
    queryFn: () => buildLocalPhotoPage(albumId, page, size, selectionState),
    enabled: Boolean(albumId),
    placeholderData: keepPreviousData,
  });
}

export function usePublicAlbumPhotos(
  token: string,
  page: number,
  size = 50,
  selectionState?: SelectionState,
  enabled = true
) {
  return useQuery({
    queryKey: photoKeys.publicAlbumPage(token, page, size, selectionState),
    // TEMPORARY: Server call commented out to read locally shared album photos.
    // queryFn: () =>
    //   albumService.getPublicSharedAlbumPhotos(token, {
    //     page,
    //     size,
    //     selectionState,
    //   }),
    queryFn: async () => {
      const album = findLocalAlbumByShareToken(token);
      if (!album) {
        return buildLocalPhotoPage("", page, size, selectionState);
      }
      return buildLocalPhotoPage(album.id, page, size, selectionState);
    },
    enabled: Boolean(token) && enabled,
    placeholderData: keepPreviousData,
  });
}

export function useUpdatePhotoStatus(albumId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    // TEMPORARY: Server call commented out so photo selection works locally offline.
    // mutationFn: ({
    //   photoId,
    //   status,
    //   comment,
    // }: {
    //   photoId: string;
    //   status: SelectionState;
    //   comment?: string | null;
    // }) => photoService.updatePhotoStatus(photoId, status, comment),
    mutationFn: async ({
      photoId,
      status,
      comment,
    }: {
      photoId: string;
      status: SelectionState;
      comment?: string | null;
    }) => {
      await readLocalPhotosAsync(albumId);
      const updated = updateLocalPhotoStatus(albumId, photoId, status, comment);
      if (updated) return updated;

      // Fallback: if HMR cleared localPhotosMemory and localStorage quota was full,
      // find the photo in React Query cache and sync it back without failing.
      const pages = queryClient.getQueriesData<
        SpringPage<ClientPhotoResponseDTO>
      >({ queryKey: photoKeys.album(albumId) });
      for (const [, pageData] of pages) {
        const match = pageData?.content.find((item) => item.id === photoId);
        if (match) {
          const next: ClientPhotoResponseDTO = {
            ...match,
            selectionState: status,
            clientComment: comment !== undefined ? comment : match.clientComment,
          };
          const merged = [
            next,
            ...readLocalPhotos(albumId).filter((p) => p.id !== photoId),
          ];
          localPhotosMemory.set(albumId, merged);
          return next;
        }
      }

      // Final fallback: never fail offline toggle
      return {
        id: photoId,
        thumbnailUrl: null,
        originalFileName: "",
        relativePath: null,
        selectionState: status,
        clientComment: comment ?? null,
        width: null,
        height: null,
      } satisfies ClientPhotoResponseDTO;
    },
    onMutate: async ({ photoId, status, comment }) => {
      await queryClient.cancelQueries({ queryKey: photoKeys.album(albumId) });
      await queryClient.cancelQueries({ queryKey: albumKeys.detail(albumId) });

      const previousPhotoPages = queryClient.getQueriesData<
        SpringPage<ClientPhotoResponseDTO>
      >({ queryKey: photoKeys.album(albumId) });
      const previousAlbumDetail = queryClient.getQueryData<AlbumResponseDTO>(
        albumKeys.detail(albumId)
      );

      let delta = 0;
      for (const [, pageData] of previousPhotoPages) {
        const match = pageData?.content.find((item) => item.id === photoId);
        if (match) {
          const wasSelected = match.selectionState === "SELECT";
          const willBeSelected = status === "SELECT";
          delta = (willBeSelected ? 1 : 0) - (wasSelected ? 1 : 0);
          break;
        }
      }

      queryClient.setQueriesData<SpringPage<ClientPhotoResponseDTO>>(
        { queryKey: photoKeys.album(albumId) },
        (old) =>
          old
            ? {
                ...old,
                content: old.content.map((item) =>
                  item.id === photoId
                    ? {
                        ...item,
                        selectionState: status,
                        clientComment:
                          comment !== undefined ? comment : item.clientComment,
                      }
                    : item
                ),
              }
            : old
      );

      if (delta !== 0) {
        queryClient.setQueryData<AlbumResponseDTO>(
          albumKeys.detail(albumId),
          (old) =>
            old
              ? {
                  ...old,
                  selectedCount: Math.max(0, (old.selectedCount ?? 0) + delta),
                }
              : old
        );
      }

      return { previousPhotoPages, previousAlbumDetail };
    },
    onSuccess: (updated) => {
      queryClient.setQueriesData<SpringPage<ClientPhotoResponseDTO>>(
        { queryKey: photoKeys.album(albumId) },
        (old) =>
          old
            ? {
                ...old,
                content: old.content.map((item) =>
                  item.id === updated.id ? updated : item
                ),
              }
            : old
      );
      void queryClient.invalidateQueries({ queryKey: photoKeys.album(albumId) });
      void queryClient.invalidateQueries({ queryKey: albumKeys.detail(albumId) });
      void queryClient.invalidateQueries({ queryKey: albumKeys.list() });
      toast.success("Photo selection updated");
    },
    onError: (error, _variables, context) => {
      if (context?.previousPhotoPages) {
        for (const [queryKey, data] of context.previousPhotoPages) {
          queryClient.setQueryData(queryKey, data);
        }
      }
      if (context?.previousAlbumDetail !== undefined) {
        queryClient.setQueryData(
          albumKeys.detail(albumId),
          context.previousAlbumDetail
        );
      }
      toast.error(getErrorMessage(error, "Failed to update photo status"));
    },
  });
}

export function useUpdatePublicPhotoSelection(token: string) {
  const queryClient = useQueryClient();

  return useMutation({
    // TEMPORARY: Server call commented out to save public client selections locally.
    // mutationFn: ({
    //   photoId,
    //   status,
    //   comment,
    // }: {
    //   photoId: string;
    //   status: SelectionState;
    //   comment?: string | null;
    // }) =>
    //   albumService.updatePublicPhotoSelection(token, photoId, status, comment),
    mutationFn: async ({
      photoId,
      status,
      comment,
    }: {
      photoId: string;
      status: SelectionState;
      comment?: string | null;
    }) => {
      const album = findLocalAlbumByShareToken(token);
      if (!album) throw new Error("Shared gallery not found");
      await readLocalPhotosAsync(album.id);
      if (
        status === "SELECT" &&
        album.maxSelectionLimit != null &&
        album.maxSelectionLimit > 0
      ) {
        const currentSelected = readLocalPhotos(album.id).filter(
          (p) => p.selectionState === "SELECT" && p.id !== photoId
        ).length;
        if (currentSelected >= album.maxSelectionLimit) {
          throw new ApiError({
            status: 400,
            errorCode: "SELECTION_LIMIT_REACHED",
            message: `Maximum selection limit of ${album.maxSelectionLimit} photos reached.`,
            timestamp: new Date().toISOString(),
            requestId: `local-${Date.now()}`,
          });
        }
      }
      const updated = updateLocalPhotoStatus(album.id, photoId, status, comment);
      if (updated) return updated;
      return {
        id: photoId,
        thumbnailUrl: null,
        originalFileName: "",
        relativePath: null,
        selectionState: status,
        clientComment: comment ?? null,
        width: null,
        height: null,
      } satisfies ClientPhotoResponseDTO;
    },
    onMutate: async ({ photoId, status, comment }) => {
      await queryClient.cancelQueries({
        queryKey: photoKeys.publicAlbum(token),
      });
      await queryClient.cancelQueries({
        queryKey: albumKeys.publicShare(token),
      });

      const previousPhotoPages = queryClient.getQueriesData<
        SpringPage<ClientPhotoResponseDTO>
      >({ queryKey: photoKeys.publicAlbum(token) });
      const previousShare = queryClient.getQueryData<ShareResponseDTO>(
        albumKeys.publicShare(token)
      );

      let delta = 0;
      for (const [, pageData] of previousPhotoPages) {
        const match = pageData?.content.find((item) => item.id === photoId);
        if (match) {
          const wasSelected = match.selectionState === "SELECT";
          const willBeSelected = status === "SELECT";
          delta = (willBeSelected ? 1 : 0) - (wasSelected ? 1 : 0);
          break;
        }
      }

      queryClient.setQueriesData<SpringPage<ClientPhotoResponseDTO>>(
        { queryKey: photoKeys.publicAlbum(token) },
        (old) =>
          old
            ? {
                ...old,
                content: old.content.map((item) =>
                  item.id === photoId
                    ? {
                        ...item,
                        selectionState: status,
                        clientComment:
                          comment !== undefined ? comment : item.clientComment,
                      }
                    : item
                ),
              }
            : old
      );

      if (delta !== 0) {
        queryClient.setQueryData<ShareResponseDTO>(
          albumKeys.publicShare(token),
          (old) =>
            old
              ? {
                  ...old,
                  selectedCount: Math.max(0, (old.selectedCount ?? 0) + delta),
                }
              : old
        );
      }

      return { previousPhotoPages, previousShare };
    },
    onSuccess: (updated) => {
      queryClient.setQueriesData<SpringPage<ClientPhotoResponseDTO>>(
        { queryKey: photoKeys.publicAlbum(token) },
        (old) =>
          old
            ? {
                ...old,
                content: old.content.map((item) =>
                  item.id === updated.id ? updated : item
                ),
              }
            : old
      );
      void queryClient.invalidateQueries({
        queryKey: photoKeys.publicAlbum(token),
      });
      void queryClient.invalidateQueries({
        queryKey: albumKeys.publicShare(token),
      });
      toast.success("Selection saved");
    },
    onError: (error, _variables, context) => {
      if (context?.previousPhotoPages) {
        for (const [queryKey, data] of context.previousPhotoPages) {
          queryClient.setQueryData(queryKey, data);
        }
      }
      if (context?.previousShare !== undefined) {
        queryClient.setQueryData(
          albumKeys.publicShare(token),
          context.previousShare
        );
      }

      if (error instanceof ApiError) {
        if (error.errorCode === "SELECTION_LIMIT_REACHED") {
          toast.error(
            error.message || "Maximum photo selection limit reached.",
            { id: "selection-limit" }
          );
          return;
        }
        if (error.errorCode === "SELECTION_LOCKED") {
          toast.error(
            error.message || "Selection is locked and cannot be modified.",
            { id: "selection-locked" }
          );
          void queryClient.invalidateQueries({
            queryKey: albumKeys.publicShare(token),
          });
          return;
        }
      }

      toast.error(getErrorMessage(error, "Failed to save selection"));
    },
  });
}

export function useDeletePhoto(albumId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    // TEMPORARY: Server call commented out to delete locally stored photos.
    // mutationFn: (photoId: string) => photoService.deletePhoto(photoId),
    mutationFn: async (photoId: string) => {
      await readLocalPhotosAsync(albumId);
      removeLocalPhotos(albumId, [photoId]);
    },
    onSuccess: (_data, photoId) => {
      queryClient.setQueriesData<SpringPage<ClientPhotoResponseDTO>>(
        { queryKey: photoKeys.album(albumId) },
        (old) =>
          old
            ? {
                ...old,
                content: old.content.filter((item) => item.id !== photoId),
                totalElements: Math.max(0, old.totalElements - 1),
              }
            : old
      );
      void queryClient.invalidateQueries({ queryKey: photoKeys.album(albumId) });
      void queryClient.invalidateQueries({ queryKey: albumKeys.detail(albumId) });
      void queryClient.invalidateQueries({ queryKey: albumKeys.list() });
      toast.success("Photo deleted");
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, "Failed to delete photo"));
    },
  });
}

export function useDeletePhotosBatch(albumId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    // TEMPORARY: Server call commented out to batch delete locally stored photos.
    // mutationFn: (photoIds: string[]) =>
    //   photoService.deletePhotosBatch({ albumId, photoIds }),
    mutationFn: async (photoIds: string[]) => {
      await readLocalPhotosAsync(albumId);
      removeLocalPhotos(albumId, photoIds);
      return { message: "Deleted", deletedCount: photoIds.length };
    },
    onSuccess: (res) => {
      void queryClient.invalidateQueries({ queryKey: photoKeys.album(albumId) });
      void queryClient.invalidateQueries({ queryKey: albumKeys.detail(albumId) });
      void queryClient.invalidateQueries({ queryKey: albumKeys.list() });
      toast.success(
        `Deleted ${res.deletedCount} ${res.deletedCount === 1 ? "photo" : "photos"}`
      );
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, "Failed to delete selected photos"));
    },
  });
}
