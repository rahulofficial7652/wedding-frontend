"use client";

import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Loader2,
  RotateCcw,
  Trash2,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatBytes } from "@/lib/utils";
import type { UploadItemStatus, UploadQueueItem } from "@/types/photo.types";

interface UploadQueuePanelProps {
  queue: UploadQueueItem[];
  isUploading: boolean;
  stats: {
    total: number;
    completed: number;
    failed: number;
    active: number;
    overallProgress: number;
  };
  onRetryItem: (localId: string) => void;
  onRetryAllFailed: () => void;
  onClearCompleted: () => void;
  onClearQueue: () => void;
  onCancelUpload?: () => void;
}

const STATUS_LABEL: Record<UploadItemStatus, string> = {
  queued: "Queued",
  processing: "Optimizing",
  presigning: "Preparing",
  uploading: "Uploading",
  confirming: "Confirming",
  completed: "Uploaded",
  failed: "Failed",
};

function formatRemainingTime(seconds: number): string {
  if (seconds <= 1) return "Almost done...";
  if (seconds < 60) return `~${seconds}s left`;
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  if (mins < 60) {
    return secs > 0 ? `~${mins}m ${secs}s left` : `~${mins}m left`;
  }
  const hrs = Math.floor(mins / 60);
  const remMins = mins % 60;
  return remMins > 0 ? `~${hrs}h ${remMins}m left` : `~${hrs}h left`;
}

export function UploadQueuePanel({
  queue,
  isUploading,
  stats,
  onRetryItem,
  onRetryAllFailed,
  onClearCompleted,
  onClearQueue,
  onCancelUpload,
}: UploadQueuePanelProps) {
  const [expanded, setExpanded] = useState(true);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const startTimeRef = useRef<number | null>(null);
  const startProgressRef = useRef<number>(0);
  const latestProgressRef = useRef<number>(stats.overallProgress);
  latestProgressRef.current = stats.overallProgress;

  useEffect(() => {
    if (isUploading) {
      if (startTimeRef.current === null) {
        startTimeRef.current = Date.now();
        startProgressRef.current = latestProgressRef.current;
        setNowMs(Date.now());
      }
      const interval = window.setInterval(() => {
        setNowMs(Date.now());
      }, 1000);
      return () => window.clearInterval(interval);
    }

    startTimeRef.current = null;
    startProgressRef.current = 0;
  }, [isUploading]);

  if (queue.length === 0) return null;

  let etaLabel: string | null = null;
  if (isUploading && startTimeRef.current !== null) {
    const elapsedSec = (nowMs - startTimeRef.current) / 1000;
    const progressGained = stats.overallProgress - startProgressRef.current;
    const remainingPct = Math.max(0, 100 - stats.overallProgress);

    if (remainingPct === 0) {
      etaLabel = "Finishing...";
    } else if (progressGained >= 1 && elapsedSec >= 1) {
      const ratePerSec = progressGained / elapsedSec;
      const estimatedSec = Math.max(1, Math.ceil(remainingPct / ratePerSec));
      etaLabel = formatRemainingTime(estimatedSec);
    } else {
      etaLabel = "Calculating...";
    }
  }

  return (
    <section
      aria-label="Upload progress queue"
      className="overflow-hidden rounded-2xl border border-rose-200/80 bg-white/90 shadow-sm backdrop-blur-sm dark:border-stone-800 dark:bg-zinc-950/80"
    >
      <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              {isUploading ? (
                <span
                  aria-hidden="true"
                  className="relative flex h-2.5 w-2.5 shrink-0"
                >
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose-400 opacity-75" />
                  <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-rose-500" />
                </span>
              ) : null}
              <h4 className="text-sm font-semibold text-foreground">
                {isUploading
                  ? `Uploading ${stats.completed} of ${stats.total} photos`
                  : stats.failed > 0
                    ? `Upload finished with ${stats.failed} failed`
                    : `Uploaded ${stats.completed} ${stats.completed === 1 ? "photo" : "photos"}`}
              </h4>
              <Badge variant="secondary" className="tabular-nums">
                {stats.overallProgress}%
              </Badge>
              {stats.failed > 0 ? (
                <Badge variant="destructive">{stats.failed} failed</Badge>
              ) : null}
            </div>

            {isUploading ? (
              <div className="flex shrink-0 items-center gap-1.5">
                {etaLabel ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-purple-200 bg-purple-50 px-2.5 py-0.5 text-[11px] font-semibold tabular-nums text-purple-700 dark:border-purple-800/60 dark:bg-purple-950/45 dark:text-purple-300">
                    <Clock className="h-3 w-3 animate-pulse" />
                    {etaLabel}
                  </span>
                ) : null}
                {onCancelUpload ? (
                  <button
                    type="button"
                    onClick={onCancelUpload}
                    aria-label="Cancel upload"
                    title="Cancel upload"
                    className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-full border border-rose-200 bg-rose-50 text-rose-600 transition-colors hover:border-rose-400 hover:bg-rose-500 hover:text-white dark:border-rose-800/60 dark:bg-rose-950/45 dark:text-rose-300 dark:hover:bg-rose-600 dark:hover:text-white"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                ) : null}
              </div>
            ) : null}
          </div>

          {/* Blue-Pink Flowing Water Progress Bar */}
          <div
            role="progressbar"
            aria-valuenow={stats.overallProgress}
            aria-valuemin={0}
            aria-valuemax={100}
            className="relative h-2 w-full overflow-hidden rounded-full bg-gradient-to-r from-sky-100/80 via-indigo-50/80 to-pink-100/80 dark:from-stone-800 dark:via-stone-800 dark:to-stone-800"
          >
            <div
              className="animate-water-flow relative h-full overflow-hidden rounded-full shadow-[0_0_12px_rgba(236,72,153,0.45)] transition-[width] duration-300 ease-out"
              style={{ width: `${Math.max(isUploading ? 3 : 0, stats.overallProgress)}%` }}
            >
              {isUploading ? (
                <>
                  <span
                    aria-hidden="true"
                    className="animate-water-ripple pointer-events-none absolute inset-0"
                  />
                  <span
                    aria-hidden="true"
                    className="animate-download-sweep pointer-events-none absolute inset-0 bg-gradient-to-r from-transparent via-white/50 to-transparent"
                  />
                </>
              ) : null}
            </div>
            {isUploading && stats.overallProgress < 100 ? (
              <span
                aria-hidden="true"
                className="animate-download-sweep pointer-events-none absolute inset-0 bg-gradient-to-r from-transparent via-sky-300/25 to-transparent"
              />
            ) : null}
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {stats.failed > 0 ? (
            <Button
              size="sm"
              variant="outline"
              disabled={isUploading}
              onClick={onRetryAllFailed}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Retry failed ({stats.failed})
            </Button>
          ) : null}

          {stats.completed > 0 && !isUploading ? (
            <Button
              size="sm"
              variant="ghost"
              onClick={stats.failed === 0 ? onClearQueue : onClearCompleted}
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear
            </Button>
          ) : null}

          <Button
            size="icon"
            variant="ghost"
            aria-label={expanded ? "Collapse upload list" : "Expand upload list"}
            onClick={() => setExpanded((prev) => !prev)}
            className="h-8 w-8"
          >
            {expanded ? (
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
          </Button>
        </div>
      </div>

      {expanded ? (
        <div className="max-h-72 divide-y divide-border overflow-y-auto border-t border-border">
          {queue.map((item) => (
            <div
              key={item.localId}
              className="flex items-center justify-between gap-3 px-4 py-2.5 text-xs"
            >
              <div className="flex min-w-0 flex-1 items-center gap-2.5">
                {item.status === "completed" ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                ) : item.status === "failed" ? (
                  <AlertCircle className="h-4 w-4 shrink-0 text-destructive" />
                ) : (
                  <Loader2 className="h-4 w-4 shrink-0 animate-spin text-rose-500" />
                )}

                <div className="min-w-0 flex-1 space-y-1">
                  <p className="truncate font-medium text-foreground">
                    {item.originalFileName}
                  </p>
                  <p className="truncate text-[11px] text-muted-foreground">
                    {item.error
                      ? item.error
                      : item.processedSize
                        ? `${formatBytes(item.fileSize)} → ${formatBytes(item.processedSize)} optimized`
                        : formatBytes(item.fileSize)}
                  </p>
                  {item.status === "uploading" ? (
                    <div className="h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-sky-100/80 dark:bg-stone-800">
                      <div
                        className="animate-water-flow relative h-full overflow-hidden rounded-full transition-[width] duration-200"
                        style={{ width: `${Math.max(4, item.progress)}%` }}
                      >
                        <span
                          aria-hidden="true"
                          className="animate-water-ripple pointer-events-none absolute inset-0"
                        />
                      </div>
                    </div>
                  ) : null}
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <span className="text-[11px] font-medium tabular-nums text-muted-foreground">
                  {item.status === "uploading"
                    ? `${item.progress}%`
                    : STATUS_LABEL[item.status]}
                </span>

                {item.status === "failed" ? (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={isUploading}
                    onClick={() => onRetryItem(item.localId)}
                    className="h-7 px-2 text-xs"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Retry
                  </Button>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      ) : null}
    </section>
  );
}
