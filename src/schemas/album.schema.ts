import { z } from "zod";

const optionalMaxSelectionLimit = z
  .string()
  .trim()
  .refine(
    (val) => val === "" || (/^\d+$/.test(val) && Number.parseInt(val, 10) >= 1),
    "Enter a whole number of 1 or more, or leave blank for unlimited"
  );

export const createAlbumSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Album title is required")
    .max(120, "Album title must be under 120 characters"),
  maxSelectionLimit: optionalMaxSelectionLimit,
  client: z
    .string()
    .trim()
});

export const shareSettingsSchema = z.object({
  expiryDays: z.coerce
    .number()
    .int("Expiry days must be a whole number")
    .min(1, "Minimum 1 day")
    .max(365, "Maximum 365 days"),
  allowDownload: z.boolean(),
  allowSelection: z.boolean(),
  maxSelectionLimit: optionalMaxSelectionLimit,
});

export type CreateAlbumFormValues = z.infer<typeof createAlbumSchema>;
export type ShareSettingsFormValues = z.infer<typeof shareSettingsSchema>;

export function parseMaxSelectionLimit(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const parsed = Number.parseInt(trimmed, 10);
  return Number.isFinite(parsed) && parsed >= 1 ? parsed : null;
}
