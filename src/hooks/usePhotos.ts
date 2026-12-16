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
    mutationFn: ({
      photoId,
      status,
      comment,
    }: {
      photoId: string;
      status: SelectionState;
      comment?: string | null;
    }) =>
      albumService.updatePublicPhotoSelection(token, photoId, status, comment),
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
    mutationFn: (photoId: string) => photoService.deletePhoto(photoId),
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
