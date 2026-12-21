"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, Loader2 } from "lucide-react";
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
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-serif text-xl font-medium">
            {isEditing ? "Edit album" : "Create wedding album"}
          </DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Update the display title and selection limit for this album."
              : "Give your wedding collection a memorable title. You can upload photos immediately after."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 pt-1">
          {submitError ? (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-xs text-destructive"
            >
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>{submitError}</span>
            </div>
          ) : null}

 <div className="space-y-2">
            <Label htmlFor="client-title">Client Name</Label>
            <Input
              id="client-title"
              placeholder="Ex : Ajay Kumar"
              autoFocus
              disabled={isPending}
              {...register("client")}
            />
            {errors.client ? (
              <p className="text-xs text-destructive">{errors.client.message}</p>
            ) : null}
          </div>
          <div className="space-y-2">
            <Label htmlFor="album-title">Album title</Label>
            <Input
              id="album-title"
              placeholder="Ex : Aarav weds Meera"
              autoFocus
              disabled={isPending}
              {...register("title")}
            />
            {errors.title ? (
              <p className="text-xs text-destructive">{errors.title.message}</p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="album-max-selection">
              Max Photos Client Can Select
            </Label>
            <Input
              id="album-max-selection"
              type="number"
              min={1}
              step={1}
              placeholder="Leave blank for unlimited"
              disabled={isPending}
              {...register("maxSelectionLimit")}
            />
            <p className="text-[11px] text-muted-foreground">
              Leave blank for unlimited selections.
            </p>
            {errors.maxSelectionLimit ? (
              <p className="text-xs text-destructive">
                {errors.maxSelectionLimit.message}
              </p>
            ) : null}
          </div>

          {/* Optional Couple Story & Studio Footer Branding */}
          <div className="space-y-3 rounded-xl border border-border/80 bg-secondary/35 p-3.5">
            <p className="text-xs font-semibold text-foreground">
              Couple Story &amp; Studio Footer (Optional)
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="story-date" className="text-xs">
                  Wedding Date
                </Label>
                <Input
                  id="story-date"
                  placeholder="Ex: 14 Dec 2026"
                  disabled={isPending}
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
                <Label htmlFor="story-note" className="text-xs">
                  Romantic Note
                </Label>
                <Input
                  id="story-note"
                  placeholder="Forever Starts Here 💕"
                  disabled={isPending}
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
                <Label htmlFor="studio-name" className="text-xs">
                  Studio Name
                </Label>
                <Input
                  id="studio-name"
                  placeholder="Lumière Studio"
                  disabled={isPending}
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
                <Label htmlFor="studio-wa" className="text-xs">
                  WhatsApp
                </Label>
                <Input
                  id="studio-wa"
                  placeholder="+91 9876543210"
                  disabled={isPending}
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
                <Label htmlFor="studio-ig" className="text-xs">
                  Instagram
                </Label>
                <Input
                  id="studio-ig"
                  placeholder="@lumiere.studio"
                  disabled={isPending}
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

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isPending}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isPending}>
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
      </DialogContent>
    </Dialog>
  );
}
