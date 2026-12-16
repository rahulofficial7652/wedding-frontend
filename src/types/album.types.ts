export interface AlbumRequestDTO {
  title: string;
  maxSelectionLimit?: number | null;
}

export interface AlbumResponseDTO {
  id: string;
  title: string;
  shareEnabled: boolean;
  shareToken: string | null;
  viewCount: number | null;
  createdAt: string;
  totalPhotos?: number | null;
  selectedCount?: number | null;
  coverThumbnailUrl?: string | null;
  maxSelectionLimit?: number | null;
  selectionSubmitted?: boolean | null;
  expiryDays?: number | null;
  allowDownload?: boolean | null;
  allowSelection?: boolean | null;
}

export interface ShareSettingsRequestDTO {
  expiryDays?: number;
  allowDownload?: boolean;
  allowSelection?: boolean;
  maxSelectionLimit?: number | null;
}

export interface ShareResponseDTO {
  id: string;
  title: string;
  shareToken: string | null;
  shareEnabled: boolean;
  expiryDays: number | null;
  allowDownload: boolean | null;
  allowSelection: boolean | null;
  viewCount: number | null;
  expiresAt: string | null;
  maxSelectionLimit?: number | null;
  selectedCount?: number | null;
  totalPhotos?: number | null;
  selectionSubmitted?: boolean | null;
}
