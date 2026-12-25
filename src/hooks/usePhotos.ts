"use client";

import {
  type InfiniteData,
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { toast } from "sonner";
import { albumKeys } from "@/hooks/useAlbums";
import { getErrorMessage } from "@/lib/api-client";
import { albumService } from "@/services/album.service";
import { photoService } from "@/services/photo.service";
import { ApiError, type SpringPage } from "@/types/api.types";
import type {
  ClientPhotoResponseDTO,
  SelectionState,
} from "@/types/photo.types";

type PhotoPageCache =
  | SpringPage<ClientPhotoResponseDTO>
  | InfiniteData<SpringPage<ClientPhotoResponseDTO>>;

function isInfinitePhotoData(
  data: unknown
): data is InfiniteData<SpringPage<ClientPhotoResponseDTO>> {
  return (
    typeof data === "object" &&
    data !== null &&
    "pages" in data &&
    Array.isArray((data as { pages?: unknown }).pages)
  );
}

function isSpringPhotoPage(
  data: unknown
): data is SpringPage<ClientPhotoResponseDTO> {
  return (
    typeof data === "object" &&
    data !== null &&
    "content" in data &&
    Array.isArray((data as { content?: unknown }).content)
  );
}

function mapCachedPhotoPages(
  data: unknown,
  transformPage: (
    page: SpringPage<ClientPhotoResponseDTO>
  ) => SpringPage<ClientPhotoResponseDTO>
): unknown {
  if (isInfinitePhotoData(data)) {
    return {
      ...data,
      pages: data.pages.map(transformPage),
    };
  }
  if (isSpringPhotoPage(data)) {
    return transformPage(data);
  }
  return data;
}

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
  albumInfinite: (
    albumId: string,
    size: number,
    selectionState?: SelectionState
  ) =>
    [
      ...photoKeys.album(albumId),
      "infinite",
      { size, selectionState: selectionState ?? "ALL" },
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
  publicAlbumInfinite: (
    token: string,
    size: number,
    selectionState?: SelectionState
  ) =>
    [
      ...photoKeys.publicAlbum(token),
      "infinite",
      { size, selectionState: selectionState ?? "ALL" },
    ] as const,
};

export function useAlbumPhotos(
  albumId: string,
  page: number,
  size = 50,
  selectionState?: SelectionState,
  enabled = true
) {
  return useQuery({
    queryKey: photoKeys.albumPage(albumId, page, size, selectionState),
    queryFn: () =>
      photoService.getAlbumPhotos(albumId, { page, size, selectionState }),
    enabled: Boolean(albumId) && enabled,
    placeholderData: keepPreviousData,
    staleTime: 0,
    refetchOnMount: "always",
    refetchOnWindowFocus: true,
  });
}

export function useInfiniteAlbumPhotos(
  albumId: string,
  size = 50,
  selectionState?: SelectionState,
  enabled = true
) {
  return useInfiniteQuery({
    queryKey: photoKeys.albumInfinite(albumId, size, selectionState),
    initialPageParam: 0,
    queryFn: ({ pageParam }) =>
      photoService.getAlbumPhotos(albumId, {
        page: pageParam,
        size,
        selectionState,
      }),
    getNextPageParam: (lastPage) =>
      lastPage.last || lastPage.number + 1 >= lastPage.totalPages
        ? undefined
        : lastPage.number + 1,
    enabled: Boolean(albumId) && enabled,
    staleTime: 0,
    refetchOnMount: "always",
    refetchOnWindowFocus: true,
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
    queryFn: () =>
      albumService.getPublicSharedAlbumPhotos(token, {
        page,
        size,
        selectionState,
      }),
    enabled: Boolean(token) && enabled,
    placeholderData: keepPreviousData,
    staleTime: 0,
    refetchOnMount: "always",
    refetchOnWindowFocus: true,
  });
}

export function useInfinitePublicAlbumPhotos(
  token: string,
  size = 50,
  selectionState?: SelectionState,
  enabled = true
) {
  return useInfiniteQuery({
    queryKey: photoKeys.publicAlbumInfinite(token, size, selectionState),
    initialPageParam: 0,
    queryFn: ({ pageParam }) =>
      albumService.getPublicSharedAlbumPhotos(token, {
        page: pageParam,
        size,
        selectionState,
      }),
    getNextPageParam: (lastPage) =>
      lastPage.last || lastPage.number + 1 >= lastPage.totalPages
        ? undefined
        : lastPage.number + 1,
    enabled: Boolean(token) && enabled,
    staleTime: 0,
    refetchOnMount: "always",
    refetchOnWindowFocus: true,
  });
}

export function useUpdatePhotoStatus(albumId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      photoId,
      status,
      comment,
    }: {
      photoId: string;
      status: SelectionState;
      comment?: string | null;
    }) => photoService.updatePhotoStatus(photoId, status, comment),
    onSuccess: (updated) => {
      const hasValidPhoto =
        Boolean(updated) &&
        typeof updated === "object" &&
        "id" in updated &&
        typeof updated.id === "string";

      if (hasValidPhoto) {
        queryClient.setQueriesData<PhotoPageCache>(
          { queryKey: photoKeys.album(albumId) },
          (old) =>
            mapCachedPhotoPages(old, (page) => ({
              ...page,
              content: page.content.map((item) =>
                item.id === updated.id ? updated : item
              ),
            })) as PhotoPageCache | undefined
        );
        // Mark filtered tabs stale without reloading the active photo grid
        void queryClient.invalidateQueries({
          queryKey: photoKeys.album(albumId),
          refetchType: "none",
        });
      } else {
        // Fallback when backend doesn't return the updated photo object
        void queryClient.invalidateQueries({
          queryKey: photoKeys.album(albumId),
        });
      }

      // Sync authoritative counts/limits from lightweight album metadata
      void queryClient.invalidateQueries({ queryKey: albumKeys.detail(albumId) });
      void queryClient.invalidateQueries({ queryKey: albumKeys.list() });
      toast.success("Photo selection updated");
    },
    onError: (error) => {
      void queryClient.invalidateQueries({ queryKey: albumKeys.detail(albumId) });
      toast.error(getErrorMessage(error, "Failed to update photo status"));
    },
  });
}

export function useUpdatePublicPhotoSelection(token: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      photoId,
      status,
      comment,
    }: {
      photoId: string;
      status: SelectionState;
      comment?: string | null;
    }) => {
      const safeStatus: SelectionState =
        status === "SELECT" || status === "PENDING" ? status : "SELECT";
      return albumService.updatePublicPhotoSelection(
        token,
        photoId,
        safeStatus,
        comment
      );
    },
    onSuccess: (updated) => {
      const hasValidPhoto =
        Boolean(updated) &&
        typeof updated === "object" &&
        "id" in updated &&
        typeof updated.id === "string";

      if (hasValidPhoto) {
        queryClient.setQueriesData<PhotoPageCache>(
          { queryKey: photoKeys.publicAlbum(token) },
          (old) =>
            mapCachedPhotoPages(old, (page) => ({
              ...page,
              content: page.content.map((item) =>
                item.id === updated.id ? updated : item
              ),
            })) as PhotoPageCache | undefined
        );
        // Mark filtered tabs stale without reloading the active photo grid
        void queryClient.invalidateQueries({
          queryKey: photoKeys.publicAlbum(token),
          refetchType: "none",
        });
      } else {
        // Fallback when backend doesn't return the updated photo object
        void queryClient.invalidateQueries({
          queryKey: photoKeys.publicAlbum(token),
        });
      }

      // Sync authoritative counts/limits from lightweight share metadata
      void queryClient.invalidateQueries({
        queryKey: albumKeys.publicShare(token),
      });
      toast.success("Selection saved");
    },
    onError: (error) => {
      void queryClient.invalidateQueries({
        queryKey: albumKeys.publicShare(token),
      });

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
    mutationFn: (photoId: string) => photoService.deletePhoto(photoId),
    onSuccess: (_data, photoId) => {
      queryClient.setQueriesData<PhotoPageCache>(
        { queryKey: photoKeys.album(albumId) },
        (old) =>
          mapCachedPhotoPages(old, (page) => ({
            ...page,
            content: page.content.filter((item) => item.id !== photoId),
            totalElements: Math.max(0, page.totalElements - 1),
          })) as PhotoPageCache | undefined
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
    mutationFn: (photoIds: string[]) =>
      photoService.deletePhotosBatch({ albumId, photoIds }),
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
