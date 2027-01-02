"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  Check,
  Clock,
  Copy,
  Download,
  ExternalLink,
  Globe,
  Heart,
  Images,
  Loader2,
  Lock,
  MessageCircle,
  RefreshCw,
  Share2,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import {
  useDisableShare,
  useGenerateShareLink,
  useRegenerateShareToken,
} from "@/hooks/useAlbums";
import { buildPublicShareUrl, formatDateTime } from "@/lib/utils";
import {
  parseMaxSelectionLimit,
  shareSettingsSchema,
  type ShareSettingsFormValues,
} from "@/schemas/album.schema";
import type { AlbumResponseDTO, ShareResponseDTO } from "@/types/album.types";

interface ShareLinkDialogProps {
  album: AlbumResponseDTO | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ShareLinkDialog({
  album,
  open,
  onOpenChange,
}: ShareLinkDialogProps) {
  const albumId = album?.id ?? "";
  const generateMutation = useGenerateShareLink(albumId);
  const disableMutation = useDisableShare(albumId);
  const regenerateMutation = useRegenerateShareToken(albumId);

  const [shareMeta, setShareMeta] = useState<ShareResponseDTO | null>(null);
  const [copied, setCopied] = useState(false);

  const {
    control,
    register,
    handleSubmit,
    getValues,
    reset,
    formState: { errors },
  } = useForm<ShareSettingsFormValues>({
    resolver: zodResolver(shareSettingsSchema),
    defaultValues: {
      expiryDays: 7,
      allowDownload: false,
      allowSelection: true,
      maxSelectionLimit: "",
    },
  });

  useEffect(() => {
    if (open && album) {
      setShareMeta(null);
      setCopied(false);
      reset({
        expiryDays: album.expiryDays ?? 7,
        allowDownload: album.allowDownload ?? false,
        allowSelection: album.allowSelection ?? true,
        maxSelectionLimit:
          album.maxSelectionLimit != null ? String(album.maxSelectionLimit) : "",
      });
    }
  }, [open, album, reset]);

  if (!album) return null;

  const isEnabled = shareMeta ? shareMeta.shareEnabled : album.shareEnabled;
  const activeToken = shareMeta?.shareToken ?? album.shareToken;
  const publicUrl = activeToken ? buildPublicShareUrl(activeToken) : "";
  const isBusy =
    generateMutation.isPending ||
    disableMutation.isPending ||
    regenerateMutation.isPending;

  const handleCopy = async () => {
    if (!publicUrl) return;
    try {
      await navigator.clipboard.writeText(publicUrl);
      setCopied(true);
      toast.success("Guest share link copied");
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Unable to copy link to clipboard");
    }
  };

  const handleShareWhatsApp = () => {
    if (!publicUrl || !album) return;
    const message = [
      `Hello! 💕 Your wedding gallery *"${album.title}"* is ready for viewing & photo selection.`,
      "",
      `🔗 Gallery Link: ${publicUrl}`,
      "",
      "Tap the ❤️ heart icon on your favorite photos and submit your final selection when done! ✨",
    ].join("\n");
    const waUrl = `https://wa.me/?text=${encodeURIComponent(message)}`;
    window.open(waUrl, "_blank", "noopener,noreferrer");
  };

  const onSaveShareSettings = async (values: ShareSettingsFormValues) => {
    const updated = await generateMutation.mutateAsync({
      expiryDays: values.expiryDays,
      allowDownload: values.allowDownload,
      allowSelection: values.allowSelection,
      maxSelectionLimit: parseMaxSelectionLimit(values.maxSelectionLimit),
    });
    setShareMeta(updated);
  };

  const handleTogglePublicAccess = async (checked: boolean) => {
    if (checked) {
      const current = getValues();
      const parsedExpiry = Number(current.expiryDays);
      const updated = await generateMutation.mutateAsync({
        expiryDays:
          Number.isFinite(parsedExpiry) && parsedExpiry >= 1 ? parsedExpiry : 7,
        allowDownload: current.allowDownload,
        allowSelection: current.allowSelection,
        maxSelectionLimit: parseMaxSelectionLimit(current.maxSelectionLimit),
      });
      setShareMeta(updated);
    } else {
      await disableMutation.mutateAsync();
      setShareMeta((prev) =>
        prev ? { ...prev, shareEnabled: false } : null
      );
    }
  };

  const handleRegenerate = async () => {
    const updated = await regenerateMutation.mutateAsync();
    setShareMeta(updated);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto rounded-3xl border-rose-200/80 p-0 shadow-2xl sm:max-w-xl dark:border-stone-800">
        {/* Top Gradient Accent Rim */}
        <div
          aria-hidden="true"
          className="h-1.5 w-full bg-gradient-to-r from-rose-400 via-purple-400 to-emerald-400"
        />

        <div className="space-y-5 p-5 sm:p-6">
          <DialogHeader className="space-y-2 text-left">
            <div className="flex items-start gap-3">
              <span
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ring-1 transition-colors ${
                  isEnabled
                    ? "bg-emerald-50 text-emerald-600 ring-emerald-200/80 dark:bg-emerald-950/50 dark:text-emerald-300 dark:ring-emerald-800/60"
                    : "bg-rose-50 text-rose-600 ring-rose-200/80 dark:bg-rose-950/50 dark:text-rose-300 dark:ring-rose-800/60"
                }`}
              >
                <Share2 className="h-5 w-5" />
              </span>
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <DialogTitle className="font-sans text-xl font-bold tracking-tight text-foreground">
                    Share gallery
                  </DialogTitle>
                  {isEnabled ? (
                    <Badge variant="success">
                      <Globe className="h-3 w-3" />
                      Live
                    </Badge>
                  ) : (
                    <Badge variant="secondary">
                      <Lock className="h-3 w-3" />
                      Private
                    </Badge>
                  )}
                </div>
                <DialogDescription className="text-xs sm:text-sm">
                  Control guest access, link expiry, and proofing permissions for{" "}
                  <span className="font-semibold text-foreground">
                    {album.title}
                  </span>
                  .
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <div className="space-y-4">
            {/* Public Guest Access Toggle Card */}
            <div
              className={`flex items-center justify-between gap-4 rounded-2xl border px-4 py-3.5 transition-all ${
                isEnabled
                  ? "border-emerald-300/80 bg-gradient-to-r from-emerald-50/80 via-white to-teal-50/60 dark:border-emerald-800/60 dark:from-emerald-950/40 dark:via-zinc-900/60 dark:to-teal-950/30"
                  : "border-border/80 bg-secondary/35"
              }`}
            >
              <div className="flex items-start gap-3">
                <span
                  className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                    isEnabled
                      ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                      : "bg-background text-muted-foreground"
                  }`}
                >
                  {isEnabled ? (
                    <Globe className="h-4 w-4" />
                  ) : (
                    <Lock className="h-4 w-4" />
                  )}
                </span>
                <div className="space-y-0.5">
                  <p className="text-sm font-semibold text-foreground">
                    Public guest access
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Anyone with the link can view this album without signing in.
                  </p>
                </div>
              </div>
              <Switch
                checked={isEnabled}
                disabled={isBusy}
                onCheckedChange={(checked) => void handleTogglePublicAccess(checked)}
                aria-label="Toggle public gallery access"
              />
            </div>

            {isEnabled && publicUrl ? (
              <div className="space-y-2.5 rounded-2xl border border-emerald-200/80 bg-emerald-50/45 p-3.5 dark:border-emerald-900/50 dark:bg-emerald-950/20">
                <Label htmlFor="share-url" className="text-xs font-semibold">
                  Guest link
                </Label>
                <div className="flex items-center gap-2">
                  <Input
                    id="share-url"
                    value={publicUrl}
                    readOnly
                    className="rounded-xl bg-background/90 font-mono text-xs"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="shrink-0 rounded-xl"
                    onClick={() => void handleCopy()}
                    title="Copy link"
                  >
                    {copied ? (
                      <Check className="h-4 w-4 text-emerald-600" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    asChild
                    className="shrink-0 rounded-xl"
                    title="Open guest view"
                  >
                    <a href={publicUrl} target="_blank" rel="noopener noreferrer">
                      <ExternalLink className="h-4 w-4" />
                    </a>
                  </Button>
                </div>
                <Button
                  type="button"
                  size="sm"
                  onClick={handleShareWhatsApp}
                  className="w-full rounded-full bg-gradient-to-r from-emerald-500 to-green-600 text-white shadow-sm hover:from-emerald-600 hover:to-green-700"
                >
                  <MessageCircle className="h-4 w-4" />
                  Share on WhatsApp
                </Button>
                {shareMeta?.expiresAt ? (
                  <p className="text-[11px] font-medium text-muted-foreground">
                    Expires on {formatDateTime(shareMeta.expiresAt)}
                  </p>
                ) : null}
              </div>
            ) : null}

            <Separator className="opacity-70" />

            <form
              onSubmit={handleSubmit(onSaveShareSettings)}
              className="space-y-4"
            >
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="expiry-days" className="text-xs font-semibold">
                    Link expiry (days)
                  </Label>
                  <div className="relative">
                    <Clock className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="expiry-days"
                      type="number"
                      min={1}
                      max={365}
                      disabled={isBusy}
                      className="rounded-xl pl-8.5"
                      {...register("expiryDays")}
                    />
                  </div>
                  {errors.expiryDays ? (
                    <p className="text-xs text-destructive">
                      {errors.expiryDays.message}
                    </p>
                  ) : null}
                </div>

                <div className="flex flex-col justify-end">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={isBusy || !isEnabled}
                    onClick={() => void handleRegenerate()}
                    className="w-full rounded-xl"
                  >
                    <RefreshCw
                      className={`h-4 w-4 ${
                        regenerateMutation.isPending ? "animate-spin" : ""
                      }`}
                    />
                    Regenerate token
                  </Button>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <Label
                    htmlFor="share-max-selection"
                    className="text-xs font-semibold"
                  >
                    Max Photos Client Can Select
                  </Label>
                  <span className="rounded-full bg-secondary px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                    Optional
                  </span>
                </div>
                <div className="relative">
                  <Images className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="share-max-selection"
                    type="number"
                    min={1}
                    step={1}
                    placeholder="Leave blank for unlimited selections"
                    disabled={isBusy}
                    className="rounded-xl pl-8.5"
                    {...register("maxSelectionLimit")}
                  />
                </div>
                {errors.maxSelectionLimit ? (
                  <p className="text-xs text-destructive">
                    {errors.maxSelectionLimit.message}
                  </p>
                ) : null}
              </div>

              <div className="space-y-3 rounded-2xl border border-rose-200/70 bg-gradient-to-br from-rose-50/50 via-white to-amber-50/40 p-4 dark:border-stone-800 dark:from-zinc-900/80 dark:via-zinc-900/60 dark:to-zinc-950">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-start gap-2.5">
                    <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-rose-500/10 text-rose-600 dark:text-rose-400">
                      <Heart className="h-3.5 w-3.5" />
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-foreground">
                        Allow client selection &amp; comments
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Let guests mark favorite photos and leave notes for retouching.
                      </p>
                    </div>
                  </div>
                  <Controller
                    control={control}
                    name="allowSelection"
                    render={({ field }) => (
                      <Switch
                        checked={field.value}
                        onCheckedChange={field.onChange}
                        disabled={isBusy}
                      />
                    )}
                  />
                </div>

                <Separator className="opacity-70" />

                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-start gap-2.5">
                    <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                      <Download className="h-3.5 w-3.5" />
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-foreground">
                        Allow photo downloads
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Show single and bulk download controls on the public gallery.
                      </p>
                    </div>
                  </div>
                  <Controller
                    control={control}
                    name="allowDownload"
                    render={({ field }) => (
                      <Switch
                        checked={field.value}
                        onCheckedChange={field.onChange}
                        disabled={isBusy}
                      />
                    )}
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <Button
                  type="button"
                  variant="outline"
                  className="rounded-full px-5"
                  onClick={() => onOpenChange(false)}
                >
                  Close
                </Button>
                <Button
                  type="submit"
                  className="rounded-full px-6 shadow-md"
                  disabled={isBusy}
                >
                  {generateMutation.isPending ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Saving...
                    </>
                  ) : isEnabled ? (
                    "Update share settings"
                  ) : (
                    "Enable & generate link"
                  )}
                </Button>
              </div>
            </form>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
