"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertCircle,
  CalendarHeart,
  Camera,
  FolderHeart,
  Heart,
  Images,
  Instagram,
  Loader2,
  MessageCircle,
  Sparkles,
  User,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useCreateAlbum, useUpdateAlbum } from "@/hooks/useAlbums";
import {
  type AlbumStoryMetadata,
  DEFAULT_ALBUM_STORY,
  getAlbumStory,
  setAlbumStory,
} from "@/lib/album-story";
import { getErrorMessage } from "@/lib/api-client";
import {
  createAlbumSchema,
  parseMaxSelectionLimit,
  type CreateAlbumFormValues,
} from "@/schemas/album.schema";
import type { AlbumResponseDTO } from "@/types/album.types";

interface CreateAlbumDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingAlbum?: AlbumResponseDTO | null;
}

export function CreateAlbumDialog({
  open,
  onOpenChange,
  editingAlbum = null,
}: CreateAlbumDialogProps) {
  const isEditing = Boolean(editingAlbum);
  const createMutation = useCreateAlbum();
  const updateMutation = useUpdateAlbum(editingAlbum?.id ?? "");
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [storyMeta, setStoryMeta] =
    useState<AlbumStoryMetadata>(DEFAULT_ALBUM_STORY);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CreateAlbumFormValues>({
    resolver: zodResolver(createAlbumSchema),
    defaultValues: {
      client: "",
      title: editingAlbum?.title ?? "",
      maxSelectionLimit:
        editingAlbum?.maxSelectionLimit != null
          ? String(editingAlbum.maxSelectionLimit)
          : "",
    },
  });

  useEffect(() => {
    if (open) {
      setSubmitError(null);
      reset({
        client: "",
        title: editingAlbum?.title ?? "",
        maxSelectionLimit:
          editingAlbum?.maxSelectionLimit != null
            ? String(editingAlbum.maxSelectionLimit)
            : "",
      });
      setStoryMeta(getAlbumStory(editingAlbum?.id ?? ""));
    }
  }, [open, editingAlbum, reset]);

  const isPending = createMutation.isPending || updateMutation.isPending;

  const onSubmit = async (values: CreateAlbumFormValues) => {
    setSubmitError(null);
    const maxSelectionLimit = parseMaxSelectionLimit(values.maxSelectionLimit);
    try {
      if (isEditing && editingAlbum) {
        const updated = await updateMutation.mutateAsync({
          title: values.title,
          maxSelectionLimit,
        });
        setAlbumStory(updated.id, storyMeta);
      } else {
        const created = await createMutation.mutateAsync({
          title: values.title,
          maxSelectionLimit,
        });
        setAlbumStory(created.id, storyMeta);
      }
      onOpenChange(false);
    } catch (error) {
      setSubmitError(
        getErrorMessage(
          error,
          isEditing ? "Failed to update album" : "Failed to create album"
        )
      );
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto rounded-3xl border-rose-200/80 p-0 shadow-2xl sm:max-w-xl dark:border-stone-800">
        {/* Top Gradient Accent Rim */}
        <div
          aria-hidden="true"
          className="h-1.5 w-full bg-gradient-to-r from-rose-400 via-purple-400 to-amber-400"
        />

        <div className="space-y-5 p-5 sm:p-6">
          <DialogHeader className="space-y-2 text-left">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 ring-1 ring-rose-200/80 dark:bg-rose-950/50 dark:text-rose-300 dark:ring-rose-800/60">
                <FolderHeart className="h-5 w-5" />
              </span>
              <div>
                <DialogTitle className="font-sans text-xl font-bold tracking-tight text-foreground">
                  {isEditing ? "Edit album" : "Create wedding album"}
                </DialogTitle>
                <DialogDescription className="text-xs sm:text-sm">
                  {isEditing
                    ? "Update the display title and selection limit for this album."
                    : "Give your wedding collection a memorable title. Upload photos right after."}
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            {submitError ? (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-xs text-destructive"
              >
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>{submitError}</span>
              </div>
            ) : null}

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="client-title" className="text-xs font-semibold">
                  Client Name
                </Label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="client-title"
                    placeholder="Ex: Ajay Kumar"
                    autoFocus
                    disabled={isPending}
                    className="rounded-xl pl-8.5"
                    {...register("client")}
                  />
                </div>
                {errors.client ? (
                  <p className="text-xs text-destructive">{errors.client.message}</p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="album-title" className="text-xs font-semibold">
                  Album Title
                </Label>
                <div className="relative">
                  <Heart className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-rose-500" />
                  <Input
                    id="album-title"
                    placeholder="Ex: Aarav weds Meera"
                    disabled={isPending}
                    className="rounded-xl pl-8.5"
                    {...register("title")}
                  />
                </div>
                {errors.title ? (
                  <p className="text-xs text-destructive">{errors.title.message}</p>
                ) : null}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <Label
                  htmlFor="album-max-selection"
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
                  id="album-max-selection"
                  type="number"
                  min={1}
                  step={1}
                  placeholder="Leave blank for unlimited selections"
                  disabled={isPending}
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

            {/* Optional Couple Story & Studio Footer Branding */}
            <div className="space-y-3 rounded-2xl border border-rose-200/70 bg-gradient-to-br from-rose-50/55 via-white to-amber-50/45 p-4 shadow-2xs dark:border-stone-800 dark:from-zinc-900/80 dark:via-zinc-900/60 dark:to-zinc-950">
              <p className="inline-flex items-center gap-1.5 text-xs font-bold text-foreground">
                <Sparkles className="h-3.5 w-3.5 text-rose-500" />
                Couple Story &amp; Studio Footer (Optional)
              </p>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label
                    htmlFor="story-date"
                    className="inline-flex items-center gap-1 text-[11px] font-semibold"
                  >
                    <CalendarHeart className="h-3 w-3 text-rose-500" />
                    Wedding Date
                  </Label>
                  <Input
                    id="story-date"
                    placeholder="Ex: 14 Dec 2026"
                    disabled={isPending}
                    className="rounded-xl bg-background/90"
                    value={storyMeta.weddingDate}
                    onChange={(e) =>
                      setStoryMeta((prev) => ({
                        ...prev,
                        weddingDate: e.target.value,
                      }))
                    }
                  />
                </div>
                <div className="space-y-1.5">
                  <Label
                    htmlFor="story-note"
                    className="inline-flex items-center gap-1 text-[11px] font-semibold"
                  >
                    <Heart className="h-3 w-3 text-rose-500" />
                    Romantic Note
                  </Label>
                  <Input
                    id="story-note"
                    placeholder="Forever Starts Here 💕"
                    disabled={isPending}
                    className="rounded-xl bg-background/90"
                    value={storyMeta.romanticNote}
                    onChange={(e) =>
                      setStoryMeta((prev) => ({
                        ...prev,
                        romanticNote: e.target.value,
                      }))
                    }
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <Label
                    htmlFor="studio-name"
                    className="inline-flex items-center gap-1 text-[11px] font-semibold"
                  >
                    <Camera className="h-3 w-3 text-muted-foreground" />
                    Studio Name
                  </Label>
                  <Input
                    id="studio-name"
                    placeholder="Jyoti Studio"
                    disabled={isPending}
                    className="rounded-xl bg-background/90"
                    value={storyMeta.studioName}
                    onChange={(e) =>
                      setStoryMeta((prev) => ({
                        ...prev,
                        studioName: e.target.value,
                      }))
                    }
                  />
                </div>
                <div className="space-y-1.5">
                  <Label
                    htmlFor="studio-wa"
                    className="inline-flex items-center gap-1 text-[11px] font-semibold"
                  >
                    <MessageCircle className="h-3 w-3 text-emerald-600" />
                    WhatsApp
                  </Label>
                  <Input
                    id="studio-wa"
                    placeholder="+91 9876543210"
                    disabled={isPending}
                    className="rounded-xl bg-background/90"
                    value={storyMeta.studioWhatsapp}
                    onChange={(e) =>
                      setStoryMeta((prev) => ({
                        ...prev,
                        studioWhatsapp: e.target.value,
                      }))
                    }
                  />
                </div>
                <div className="space-y-1.5">
                  <Label
                    htmlFor="studio-ig"
                    className="inline-flex items-center gap-1 text-[11px] font-semibold"
                  >
                    <Instagram className="h-3 w-3 text-pink-600" />
                    Instagram
                  </Label>
                  <Input
                    id="studio-ig"
                    placeholder="@photexa.studio"
                    disabled={isPending}
                    className="rounded-xl bg-background/90"
                    value={storyMeta.studioInstagram}
                    onChange={(e) =>
                      setStoryMeta((prev) => ({
                        ...prev,
                        studioInstagram: e.target.value,
                      }))
                    }
                  />
                </div>
              </div>
            </div>

            <DialogFooter className="gap-2 pt-1">
              <Button
                type="button"
                variant="outline"
                className="rounded-full px-5"
                onClick={() => onOpenChange(false)}
                disabled={isPending}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="rounded-full px-6 shadow-md"
                disabled={isPending}
              >
                {isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    {isEditing ? "Saving..." : "Creating..."}
                  </>
                ) : isEditing ? (
                  "Save changes"
                ) : (
                  "Create album"
                )}
              </Button>
            </DialogFooter>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  );
}
