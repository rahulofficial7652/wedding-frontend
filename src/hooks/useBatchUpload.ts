"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { albumKeys } from "@/hooks/useAlbums";
import { addLocalPhotos, photoKeys, readLocalPhotosAsync } from "@/hooks/usePhotos";
import { getErrorMessage } from "@/lib/api-client";
import {
  generateWebPThumbnail,
  type ProcessedImageResult,
} from "@/lib/image-processor";
import { photoService } from "@/services/photo.service";
import { ApiError } from "@/types/api.types";
import type {
  ClientPhotoResponseDTO,
  FileMetaDTO,
  UploadQueueItem,
} from "@/types/photo.types";

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Failed to read image preview"));
    reader.readAsDataURL(blob);
  });
}

const MAX_BATCH_SIZE = 100; // Matches backend @Size(max = 100)
const UPLOAD_CONCURRENCY = 6;
const PROCESS_CONCURRENCY = 4;

interface PreparedQueueEntry {
  item: UploadQueueItem;
  processed: ProcessedImageResult;
}

async function runWithConcurrency<T>(
  items: T[],
  limit: number,
  worker: (item: T, index: number) => Promise<void>
): Promise<void> {
  if (items.length === 0) return;
  let nextIndex = 0;

  async function consume(): Promise<void> {
    while (nextIndex < items.length) {
      const current = nextIndex;
      nextIndex += 1;
      const entry = items[current];
      if (entry !== undefined) {
        await worker(entry, current);
      }
    }
  }

  const workers = Array.from(
    { length: Math.min(limit, items.length) },
    () => consume()
  );
  await Promise.all(workers);
}

function getRelativePath(file: File): string | undefined {
  const withPath = file as File & { webkitRelativePath?: string };
  if (
    typeof withPath.webkitRelativePath === "string" &&
    withPath.webkitRelativePath.trim().length > 0
  ) {
    return withPath.webkitRelativePath;
  }
  return undefined;
}

export function useBatchUpload(albumId: string) {
  const queryClient = useQueryClient();
  const [queue, setQueue] = useState<UploadQueueItem[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const isRunningRef = useRef(false);

  const updateItem = useCallback(
    (localId: string, patch: Partial<UploadQueueItem>) => {
      setQueue((prev) =>
        prev.map((item) =>
          item.localId === localId ? { ...item, ...patch } : item
        )
      );
    },
    []
  );

  const processBatchEntries = useCallback(
    async (entries: UploadQueueItem[]) => {
      if (entries.length === 0) return;
      isRunningRef.current = true;
      setIsUploading(true);

      let totalSucceeded = 0;
      let totalFailed = 0;

      try {
        // Split into backend-compliant chunks of at most 100 files
        for (let offset = 0; offset < entries.length; offset += MAX_BATCH_SIZE) {
          const chunk = entries.slice(offset, offset + MAX_BATCH_SIZE);
          const prepared: PreparedQueueEntry[] = [];

          // Step 1: Client-side HTML5 Canvas WebP thumbnail generation
          await runWithConcurrency(chunk, PROCESS_CONCURRENCY, async (item) => {
            updateItem(item.localId, {
              status: "processing",
              progress: 5,
              error: undefined,
            });
            try {
              const processed = await generateWebPThumbnail(item.file);
              prepared.push({ item, processed });
              updateItem(item.localId, {
                status: "presigning",
                progress: 15,
                processedSize: processed.fileSize,
              });
            } catch (err) {
              totalFailed += 1;
              updateItem(item.localId, {
                status: "failed",
                progress: 0,
                error: getErrorMessage(err, "Image processing failed"),
              });
            }
          });

          if (prepared.length === 0) {
            continue;
          }

          // TEMPORARY: Local offline upload bypass so photos upload without backend server.
          const newLocalPhotos: ClientPhotoResponseDTO[] = [];
          for (const { item, processed } of prepared) {
            try {
              const photoId = `local-photo-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
              const thumbnailUrl = await blobToDataUrl(processed.blob);
              newLocalPhotos.push({
                id: photoId,
                thumbnailUrl,
                originalFileName: item.originalFileName,
                relativePath: item.relativePath ?? null,
                selectionState: "PENDING",
                clientComment: null,
                width: processed.width ?? null,
                height: processed.height ?? null,
              });
              totalSucceeded += 1;
              updateItem(item.localId, {
                photoId,
                status: "completed",
                progress: 100,
                error: undefined,
              });
            } catch (err) {
              totalFailed += 1;
              updateItem(item.localId, {
                status: "failed",
                progress: 0,
                error: getErrorMessage(err, "Local preview failed"),
              });
            }
          }
          if (newLocalPhotos.length > 0) {
            await readLocalPhotosAsync(albumId);
            addLocalPhotos(albumId, newLocalPhotos);
          }

          /*
          // Step 2: Request presigned S3 PUT URLs from Spring Boot backend
          const filesPayload: FileMetaDTO[] = prepared.map(
            ({ item, processed }) => ({
              originalFileName: item.originalFileName,
              relativePath: item.relativePath,
              mimeType: processed.mimeType,
              fileSize: processed.fileSize,
              width: processed.width,
              height: processed.height,
            })
          );

          let presignedItems: Array<{
            photoId: string;
            uploadUrl: string;
            entry: PreparedQueueEntry;
          }> = [];

          try {
            const presignResponse = await photoService.presignBatch({
              albumId,
              files: filesPayload,
            });

            presignedItems = prepared.map((entry, idx) => {
              const presigned = presignResponse.items[idx];
              if (!presigned) {
                throw new Error(
                  `Missing presigned upload URL for ${entry.item.originalFileName}`
                );
              }
              updateItem(entry.item.localId, {
                photoId: presigned.photoId,
                status: "uploading",
                progress: 20,
              });
              return {
                photoId: presigned.photoId,
                uploadUrl: presigned.uploadUrl,
                entry,
              };
            });
          } catch (err) {
            const message = getErrorMessage(
              err,
              "Failed to obtain upload URLs"
            );
            for (const { item } of prepared) {
              totalFailed += 1;
              updateItem(item.localId, {
                status: "failed",
                progress: 0,
                error: message,
              });
            }
            if (err instanceof ApiError) {
              toast.error(message, { id: err.errorCode });
              if (
                err.errorCode === "STORAGE_LIMIT_REACHED" ||
                err.errorCode === "PLAN_EXPIRED" ||
                err.errorCode === "ACCOUNT_INACTIVE"
              ) {
                break;
              }
            }
            continue;
          }

          // Step 3: Concurrency-controlled direct S3 PUT uploads
          const uploadedPhotoIds: string[] = [];
          const failedPhotoIds: string[] = [];

          await runWithConcurrency(
            presignedItems,
            UPLOAD_CONCURRENCY,
            async ({ photoId, uploadUrl, entry }) => {
              try {
                await photoService.uploadToPresignedUrl(
                  uploadUrl,
                  entry.processed.blob,
                  entry.processed.mimeType,
                  (percent) => {
                    const scaled = Math.min(95, 20 + Math.round(percent * 0.75));
                    updateItem(entry.item.localId, { progress: scaled });
                  }
                );
                uploadedPhotoIds.push(photoId);
                updateItem(entry.item.localId, {
                  status: "confirming",
                  progress: 96,
                });
              } catch (err) {
                failedPhotoIds.push(photoId);
                totalFailed += 1;
                updateItem(entry.item.localId, {
                  status: "failed",
                  progress: 0,
                  error: getErrorMessage(err, "Direct storage upload failed"),
                });
              }
            }
          );

          // Step 4: Confirm batch status with Spring Boot backend
          if (uploadedPhotoIds.length > 0 || failedPhotoIds.length > 0) {
            try {
              await photoService.confirmBatch({
                albumId,
                uploadedPhotoIds,
                failedPhotoIds,
              });

              const uploadedSet = new Set(uploadedPhotoIds);
              for (const { photoId, entry } of presignedItems) {
                if (uploadedSet.has(photoId)) {
                  totalSucceeded += 1;
                  updateItem(entry.item.localId, {
                    status: "completed",
                    progress: 100,
                    error: undefined,
                  });
                }
              }
            } catch (err) {
              const message = getErrorMessage(
                err,
                "Failed to confirm uploaded batch"
              );
              const uploadedSet = new Set(uploadedPhotoIds);
              for (const { photoId, entry } of presignedItems) {
                if (uploadedSet.has(photoId)) {
                  totalFailed += 1;
                  updateItem(entry.item.localId, {
                    status: "failed",
                    progress: 0,
                    error: message,
                  });
                }
              }
              if (err instanceof ApiError) {
                toast.error(message, { id: err.errorCode });
              }
            }
          }
          */
        }

        if (totalSucceeded > 0) {
          await queryClient.invalidateQueries({
            queryKey: photoKeys.album(albumId),
          });
          await queryClient.invalidateQueries({
            queryKey: albumKeys.detail(albumId),
          });
          await queryClient.invalidateQueries({
            queryKey: albumKeys.list(),
          });
          toast.success(
            `Uploaded ${totalSucceeded} ${totalSucceeded === 1 ? "photo" : "photos"}`
          );
        }
        if (totalFailed > 0) {
          toast.error(
            `${totalFailed} ${totalFailed === 1 ? "photo" : "photos"} failed to upload. You can retry below.`
          );
        }
      } finally {
        isRunningRef.current = false;
        setIsUploading(false);
      }
    },
    [albumId, queryClient, updateItem]
  );

  const enqueueFiles = useCallback(
    async (files: File[], targetFolder?: string | null) => {
      const imageFiles = files.filter((file) =>
        file.type.startsWith("image/")
      );
      const skippedCount = files.length - imageFiles.length;
      if (skippedCount > 0) {
        toast.warning(
          `Skipped ${skippedCount} non-image ${skippedCount === 1 ? "file" : "files"}`
        );
      }
      if (imageFiles.length === 0) return;

      const cleanFolder = targetFolder?.trim() || null;

      const newItems: UploadQueueItem[] = imageFiles.map((file) => {
        const existingPath = getRelativePath(file);
        const relativePath =
          existingPath ??
          (cleanFolder ? `${cleanFolder}/${file.name}` : undefined);
        return {
          localId: `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`,
          file,
          originalFileName: file.name,
          relativePath,
          fileSize: file.size,
          progress: 0,
          status: "queued",
        };
      });

      setQueue((prev) => [...newItems, ...prev]);

      if (!isRunningRef.current) {
        await processBatchEntries(newItems);
      }
    },
    [processBatchEntries]
  );

  const retryItem = useCallback(
    async (localId: string) => {
      if (isRunningRef.current) {
        toast.info("Wait for the current upload batch to finish before retrying.");
        return;
      }
      const target = queue.find((item) => item.localId === localId);
      if (!target) return;

      updateItem(localId, { status: "queued", progress: 0, error: undefined });
      await processBatchEntries([target]);
    },
    [processBatchEntries, queue, updateItem]
  );

  const retryAllFailed = useCallback(async () => {
    if (isRunningRef.current) {
      toast.info("Wait for the current upload batch to finish before retrying.");
      return;
    }
    const failedItems = queue.filter((item) => item.status === "failed");
    if (failedItems.length === 0) return;

    for (const item of failedItems) {
      updateItem(item.localId, {
        status: "queued",
        progress: 0,
        error: undefined,
      });
    }
    await processBatchEntries(failedItems);
  }, [processBatchEntries, queue, updateItem]);

  const clearCompleted = useCallback(() => {
    setQueue((prev) => prev.filter((item) => item.status !== "completed"));
  }, []);

  const clearQueue = useCallback(() => {
    if (isRunningRef.current) return;
    setQueue([]);
  }, []);

  const stats = useMemo(() => {
    const total = queue.length;
    const completed = queue.filter((i) => i.status === "completed").length;
    const failed = queue.filter((i) => i.status === "failed").length;
    const active = total - completed - failed;
    const overallProgress =
      total === 0
        ? 0
        : Math.round(
            queue.reduce((acc, item) => acc + item.progress, 0) / total
          );
    return { total, completed, failed, active, overallProgress };
  }, [queue]);

  return {
    queue,
    isUploading,
    stats,
    enqueueFiles,
    retryItem,
    retryAllFailed,
    clearCompleted,
    clearQueue,
  };
}
