"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { getErrorMessage } from "@/lib/api-client";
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

export function useAlbums() {
  return useQuery({
    queryKey: albumKeys.list(),
    queryFn: () => albumService.getAllAlbums(),
  });
}

export function useAlbum(albumId: string) {
  return useQuery({
    queryKey: albumKeys.detail(albumId),
    queryFn: () => albumService.getAlbumById(albumId),
    enabled: Boolean(albumId),
    staleTime: 0,
    refetchOnMount: "always",
    refetchOnWindowFocus: true,
  });
}

export function useCreateAlbum() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: AlbumRequestDTO) => albumService.createAlbum(payload),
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
    mutationFn: (payload: AlbumRequestDTO) =>
      albumService.updateAlbum(albumId, payload),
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
    mutationFn: (albumId: string) => albumService.deleteAlbum(albumId),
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

export function useGenerateShareLink(albumId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload?: ShareSettingsRequestDTO) =>
      albumService.generateShareLink(albumId, payload),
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
    mutationFn: () => albumService.disableShare(albumId),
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
    mutationFn: () => albumService.regenerateShareToken(albumId),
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
    queryFn: () => albumService.getPublicSharedAlbum(token),
    enabled: Boolean(token),
    staleTime: 0,
    refetchOnMount: "always",
    refetchOnWindowFocus: true,
  });
}

export function useSubmitPublicSelection(token: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => albumService.submitPublicSelection(token),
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
    mutationFn: () => albumService.reopenSelection(albumId),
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
