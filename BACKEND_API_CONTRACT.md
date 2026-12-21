# Lumière (Wedding Album SaaS) — Backend API & DTO Contract (New Endpoints + Existing Updates)

> **Purpose:** Share this document directly with the Spring Boot backend engineer.
> **Base Path:** `/api/v1`
> **Stack:** Spring Boot 3 · PostgreSQL · Cloudflare R2 / AWS S3 (Presigned URLs)
> **Goal:** Move all features currently stored in frontend `localStorage` (`credit-wallet.ts`, `album-story.ts`, `album-cover.ts`, `useAlbumFolders.ts`) onto real, multi-device, secure backend APIs.

---

## 1. Priority Roadmap

| Priority | Module | Why it is needed |
| --- | --- | --- |
| **P0 (Critical)** | **Studio Wallet, Credits & Album Accept** | Credits & "Accepted/Complete" status are currently in `localStorage` (easily tampered in DevTools & not synced across devices). |
| **P0 (Critical)** | **Album Story & Studio Branding Profile** | Wedding Date, Romantic Note, Client Name, Studio Name, WhatsApp & Instagram are invisible to clients on `/share/{token}` right now. |
| **P0 (Critical)** | **Existing DTO Additions (`AlbumResponseDTO`, `ShareResponseDTO`)** | Eliminates N+1 photo preview fetches on `/albums` and fixes wrong `commentedCount` / missing `submittedAt` / `accepted`. |
| **P1 (High)** | **Custom Album Cover** | Currently stored as base64 dataURL in `localStorage` (5 MB quota crash risk & not visible on other devices). |
| **P1 (High)** | **Photo Folders / Categories & Reorder** | Currently `localStorage` only; not visible to clients or synced in `selected-export` across devices. |
| **P2 (Nice-to-Have)** | **Auth `/me`, Forgot/Reset Password, Server Search, Notifications & ZIP** | Session verification, self-service password reset, server-side search for 1000+ photos, submit notification, bulk client ZIP. |

---

## 2. Global Conventions (Match Existing Backend)

### 2.1 Authentication & Roles
- Authenticated routes accept existing `HttpOnly` cookie `token` **and/or** `Authorization: Bearer <jwt>`.
- Public guest routes (`/api/v1/album/share/public/**`) require **no auth**.
- Super Admin routes (`/api/v1/admin/**`) require `role === "SUPERADMIN"` strictly.
- Existing roles: `ADMIN`, `PHOTOGRAPHER`, `SUPERADMIN`.

### 2.2 Global Error Response Format (Unchanged)
```json
{
  "status": 400,
  "errorCode": "INSUFFICIENT_CREDITS",
  "message": "Not enough credits. Required: 200, Available: 120.",
  "timestamp": "2026-12-20T13:00:00Z",
  "requestId": "req-9f1c2b3a"
}
```

### 2.3 New Error Codes to Add
| HTTP Status | `errorCode` | When to return |
| --- | --- | --- |
| `400` | `ALBUM_NOT_SUBMITTED` | Admin calls `/accept` before client has submitted (`selectionSubmitted == false`). |
| `402` (or `409`) | `INSUFFICIENT_CREDITS` | Accepting an album requires more incremental credits than photographer's current balance. |
| `409` | `ALBUM_ALREADY_ACCEPTED` | Only if caller expects strict non-idempotency (recommended: make `/accept` **idempotent** for same `selectedCount` instead — see Section 4.1). |
| `409` | `FOLDER_ALREADY_EXISTS` | Creating/renaming a folder with a case-insensitive duplicate name in the same album. |
| `404` | `FOLDER_NOT_FOUND` | Folder ID does not exist or belongs to a different album. |
| `404` | `COVER_PHOTO_NOT_FOUND` | Setting album cover to a `photoId` that does not belong to that album. |
| `400` | `INVALID_RESET_TOKEN` | Forgot/reset password token is missing, malformed, or already used. |
| `400` | `RESET_TOKEN_EXPIRED` | Password reset token has expired. |

### 2.4 Existing Error Codes (Keep Unchanged)
`ACCOUNT_INACTIVE` (403), `PLAN_EXPIRED` (403), `ALBUM_LIMIT_REACHED` (403), `STORAGE_LIMIT_REACHED` (403), `SELECTION_LIMIT_REACHED` (400), `SELECTION_LOCKED` (403), `SHARE_LINK_EXPIRED` (410/403), `SHARING_DISABLED` (403).

### 2.5 Pagination
Use existing Spring `Page<T>` response format (`content`, `totalElements`, `totalPages`, `size`, `number`, `first`, `last`, `empty`, `numberOfElements`), clamping `size` to `1..100`.

### 2.6 Upload Presign Constraints (Keep Unchanged)
- Allowed MIME types: `image/jpeg`, `image/jpg`, `image/webp`, `image/png`.
- Max file size: `5 MB`.
- Client uploads directly with `PUT <uploadUrl>` and **only** `Content-Type: <mimeType>` header (no `Authorization` header).

---

## 3. Updates Required on Existing Endpoints & DTOs

### 3.1 `AlbumRequestDTO` (`POST /api/v1/album/create`, `PATCH /api/v1/album/update/{id}`)
Keep existing fields and add optional story/client fields (on `PATCH`, only update non-null fields or document full-replace behavior clearly):

```json
{
  "title": "Aarav weds Meera",
  "clientName": "Ajay Kumar",
  "maxSelectionLimit": 200,
  "weddingDate": "14 Dec 2026",
  "romanticNote": "Forever Starts Here",
  "studioName": "Royal Lens Studio",
  "studioWhatsapp": "+91 9876543210",
  "studioInstagram": "@royallens.studio"
}
```
- **Validation:**
  - `title`: required, trimmed, 1–120 chars.
  - `clientName`: optional, max 120 chars.
  - `maxSelectionLimit`: optional, integer `>= 1` or `null` (unlimited).
  - `weddingDate`: optional, max 60 chars (display string e.g. `"14 Dec 2026"` or ISO date — keep string if free-form).
  - `romanticNote`: optional, max 300 chars.
  - `studioName`: optional, max 100 chars (if omitted on create, default from photographer's Studio Profile).
  - `studioWhatsapp`: optional, max 30 chars.
  - `studioInstagram`: optional, max 150 chars (handle like `@studio` or full URL).

### 3.2 `AlbumResponseDTO` (`GET /getAllAlbum`, `GET /get/{id}`, `POST /create`, `PATCH /update/{id}`)
Add these fields so `/albums` avoids N+1 photo fetches and tracks Complete/Pending strictly from DB:

```json
{
  "id": "uuid",
  "title": "Aarav weds Meera",
  "clientName": "Ajay Kumar",
  "shareEnabled": true,
  "shareToken": "abc123token",
  "viewCount": 42,
  "createdAt": "2026-12-01T10:15:30Z",
  "totalPhotos": 480,
  "selectedCount": 200,
  "commentedCount": 18,
  "coverThumbnailUrl": "https://cdn.example.com/covers/xxx.webp",
  "maxSelectionLimit": 200,
  "selectionSubmitted": true,
  "submittedAt": "2026-12-10T18:22:00Z",
  "accepted": true,
  "acceptedAt": "2026-12-11T09:00:00Z",
  "creditsCharged": 200,
  "expiryDays": 7,
  "allowDownload": false,
  "allowSelection": true,
  "weddingDate": "14 Dec 2026",
  "romanticNote": "Forever Starts Here",
  "studioName": "Royal Lens Studio",
  "studioWhatsapp": "+91 9876543210",
  "studioInstagram": "@royallens.studio"
}
```
> **Cover URL fallback rule:** If no custom cover is set, return the first `READY` photo's signed/CDN `thumbnailUrl` (or `null` if album has 0 photos). This removes the current N+1 `GET /api/v1/photos/album/{id}?size=1` call per card.

### 3.3 `ShareResponseDTO` (`GET /api/v1/album/share/public/{token}`, `POST /share/{albumId}`, `PATCH /share/{albumId}/regenerate`, `POST /share/public/{token}/submit`)
Add the story/branding & folder summary fields so guests on **any device** see the real wedding details:

```json
{
  "id": "uuid",
  "title": "Aarav weds Meera",
  "clientName": "Ajay Kumar",
  "shareToken": "abc123token",
  "shareEnabled": true,
  "expiryDays": 7,
  "allowDownload": false,
  "allowSelection": true,
  "viewCount": 42,
  "expiresAt": "2026-12-27T10:15:30Z",
  "maxSelectionLimit": 200,
  "selectedCount": 145,
  "totalPhotos": 480,
  "selectionSubmitted": false,
  "submittedAt": null,
  "coverThumbnailUrl": "https://cdn.example.com/covers/xxx.webp",
  "weddingDate": "14 Dec 2026",
  "romanticNote": "Forever Starts Here",
  "studioName": "Royal Lens Studio",
  "studioWhatsapp": "+91 9876543210",
  "studioInstagram": "@royallens.studio",
  "folders": [
    { "id": "uuid", "name": "Pre-Wedding", "sortOrder": 0, "photoCount": 60 },
    { "id": "uuid", "name": "Haldi", "sortOrder": 1, "photoCount": 120 }
  ]
}
```

### 3.4 `ClientPhotoResponseDTO` (`GET /photos/album/{albumId}`, `GET /album/share/public/{token}/photos`)
Add `folderId` and `folderName`, plus optional query params `folderId` and `search`:
- Query params to add:
  - `folderId` (optional UUID or `"UNCATEGORIZED"` sentinel)
  - `search` (optional string, case-insensitive substring match on `originalFileName`) — **authenticated route** (public optional).
- Fields to add on `ClientPhotoResponseDTO`:
```json
{
  "id": "uuid",
  "thumbnailUrl": "https://...",
  "originalFileName": "DSC_0142.JPG",
  "relativePath": "Haldi/DSC_0142.JPG",
  "folderId": "uuid-or-null",
  "folderName": "Haldi",
  "selectionState": "SELECT",
  "clientComment": "Slightly brighten face",
  "width": 1600,
  "height": 1067
}
```

### 3.5 `SelectedPhotoExportDTO` (`GET /api/v1/photos/album/{albumId}/selected-export`)
Ensure `folderPath` / `relativePath` reflects the **current assigned folder** in DB (even if the photo was moved after upload):
```json
{
  "photoId": "uuid",
  "originalFileName": "DSC_0142.JPG",
  "baseName": "DSC_0142",
  "relativePath": "Haldi/DSC_0142.JPG",
  "folderPath": "Haldi",
  "clientComment": "Slightly brighten face"
}
```

### 3.6 `AdminUserDTO` (`GET /api/v1/admin/users`, `POST /api/v1/admin/users`, `PATCH .../status`, `PATCH .../plan`)
Add `creditBalance`:
```json
{
  "id": "uuid",
  "name": "Royal Lens Studio",
  "email": "studio@example.com",
  "role": "PHOTOGRAPHER",
  "active": true,
  "albumCount": 12,
  "maxAlbums": 50,
  "storageUsedMb": 1820.5,
  "maxStorageMb": 10240,
  "creditBalance": 1250,
  "planExpiresAt": "2027-01-01T00:00:00Z",
  "adminNote": "Paid via UPI #1234",
  "createdAt": "2026-10-01T08:00:00Z"
}
```

### 3.7 `PATCH /api/v1/album/share/{albumId}/reopen` Behavior Update
When photographer reopens selection:
- Set `selectionSubmitted = false`, `submittedAt = null`.
- Reset `accepted = false` (so photographer must click **Accept** again after client re-submits).
- **DO NOT** reset `creditsCharged`! Keep `creditsCharged` so next Accept only charges **incremental** newly selected photos (`max(0, selectedCount - creditsCharged)`).

---

## 4. New Backend Endpoints (Detailed Spec)

### 4.1 Module 1 — Studio Wallet, Credits & Album Accept (P0)

> **Business Rule:**
> - Uploading photos & client browsing are **100% free**.
> - `1 Credit = 1 Client-Selected Photo`.
> - Credits are deducted **only** when the photographer/admin clicks **Accept Selection** on a submitted album.
> - New user signup receives `300` free trial credits (configurable via `app.wallet.default-trial-credits`).
> - If an album is reopened and client adds more photos (e.g. from 100 → 120), next Accept charges **only the delta** (`120 - 100 = 20` credits).

#### `GET /api/v1/wallet` (Auth: `ADMIN` / `PHOTOGRAPHER` / `SUPERADMIN`)
Returns logged-in user's wallet balance and recent transactions.
- **Query Params:** `page` (default `0`), `size` (default `20`, max `100`).
- **Response `200 OK`:**
```json
{
  "balance": 1250,
  "totalCredited": 1500,
  "totalUsed": 250,
  "transactions": {
    "content": [
      {
        "id": "uuid",
        "type": "DEBIT_ALBUM_ACCEPT",
        "amount": -200,
        "balanceAfter": 1250,
        "albumId": "uuid",
        "albumTitle": "Aarav weds Meera",
        "packId": null,
        "note": "Accepted client selection (200 photos)",
        "createdBy": "uuid",
        "createdAt": "2026-12-11T09:00:00Z"
      },
      {
        "id": "uuid",
        "type": "CREDIT_ADMIN_TOPUP",
        "amount": 1200,
        "balanceAfter": 1450,
        "albumId": null,
        "albumTitle": null,
        "packId": "season",
        "note": "UPI #987654",
        "createdBy": "uuid-superadmin",
        "createdAt": "2026-12-05T14:20:00Z"
      }
    ],
    "totalElements": 2,
    "totalPages": 1,
    "size": 20,
    "number": 0,
    "first": true,
    "last": true,
    "empty": false,
    "numberOfElements": 2
  }
}
```
- **Transaction `type` enum:** `CREDIT_TRIAL`, `CREDIT_ADMIN_TOPUP`, `CREDIT_PAYMENT`, `DEBIT_ALBUM_ACCEPT`, `CREDIT_ADJUSTMENT`, `DEBIT_ADJUSTMENT`.

#### `GET /api/v1/wallet/packs` (Public or Auth)
Returns active credit packs (replaces hardcoded `CREDIT_PACKS` on frontend).
- **Response `200 OK`:**
```json
[
  {
    "id": "starter",
    "name": "Starter Recharge",
    "badge": null,
    "priceInr": 499,
    "credits": 300,
    "perPhotoRate": "~₹1.66 / selected photo",
    "description": "Great for trying out 1–2 wedding galleries with zero expiry.",
    "active": true,
    "sortOrder": 1
  },
  {
    "id": "season",
    "name": "Season Pack",
    "badge": "Popular",
    "priceInr": 1499,
    "credits": 1200,
    "perPhotoRate": "~₹1.24 / selected photo",
    "description": "Built for peak wedding season — covers multiple full weddings.",
    "active": true,
    "sortOrder": 2
  },
  {
    "id": "pro",
    "name": "Pro Studio Pack",
    "badge": null,
    "priceInr": 4999,
    "credits": 5000,
    "perPhotoRate": "~₹0.99 / selected photo",
    "description": "Lowest per-photo rate for busy photography studios.",
    "active": true,
    "sortOrder": 3
  }
]
```

#### `POST /api/v1/album/{albumId}/accept` (Auth: Owner photographer / admin)
Accepts a submitted album, atomically deducts incremental credits, and marks album Complete.
- **Request Body:** None (empty body or `{}`).
- **Transactional Logic (MUST use pessimistic lock or atomic conditional update on user's wallet):**
  1. Verify album belongs to logged-in user.
  2. If `selectionSubmitted == false` → return `400 ALBUM_NOT_SUBMITTED`.
  3. Compute `currentSelected = count(photos where albumId = ? and selectionState = 'SELECT')`.
  4. Compute `toDeduct = max(0, currentSelected - album.creditsCharged)`.
  5. If `toDeduct > 0`:
     - Lock wallet row (`SELECT ... FOR UPDATE`).
     - If `user.creditBalance < toDeduct` → return `402` (or `409`) `INSUFFICIENT_CREDITS` with message including required & available credits.
     - Deduct `toDeduct` from `user.creditBalance`, insert `WalletTransaction(DEBIT_ALBUM_ACCEPT)`.
     - Update `album.creditsCharged = album.creditsCharged + toDeduct`.
  6. Set `album.accepted = true`, `album.acceptedAt = now()`.
  7. Return `200 OK` (calling `/accept` again when already accepted with no new selections is idempotent and returns `deducted: 0`).
- **Response `200 OK`:**
```json
{
  "albumId": "uuid",
  "accepted": true,
  "acceptedAt": "2026-12-11T09:00:00Z",
  "selectedCount": 200,
  "alreadyCharged": 0,
  "deducted": 200,
  "totalCreditsCharged": 200,
  "remainingBalance": 1250
}
```

#### `POST /api/v1/admin/users/{userId}/credits` (Auth: `SUPERADMIN` ONLY)
Manually top up (or adjust) a specific photographer's credit balance after UPI/bank payment.
- **Request Body:**
```json
{
  "amount": 1200,
  "packId": "season",
  "note": "UPI ref #1234567890"
}
```
  - `amount`: required non-zero integer (positive = credit, negative = debit adjustment). Cannot push balance `< 0`.
  - `packId`: optional string (reference to `credit_packs.id`).
  - `note`: optional string, max 300 chars.
- **Response `200 OK`:**
```json
{
  "userId": "uuid",
  "previousBalance": 300,
  "amountAdded": 1200,
  "newBalance": 1500,
  "transactionId": "uuid",
  "createdAt": "2026-12-20T13:05:00Z"
}
```

---

### 4.2 Module 2 — Studio Branding Profile (P0)

Used to pre-fill Studio Name, WhatsApp & Instagram automatically when creating new albums.

#### `GET /api/v1/profile/studio` (Auth)
- **Response `200 OK`:**
```json
{
  "studioName": "Royal Lens Studio",
  "studioWhatsapp": "+91 9876543210",
  "studioInstagram": "@royallens.studio"
}
```

#### `PATCH /api/v1/profile/studio` (Auth)
- **Request Body:** Same fields (all optional; max lengths: `studioName` 100, `studioWhatsapp` 30, `studioInstagram` 150).
- **Response `200 OK`:** Updated profile object.

> **Convenience rule:** On `POST /api/v1/album/create`, if the photographer passes `studioName` / `studioWhatsapp` / `studioInstagram`, save them on the album **and** optionally update their default Studio Profile if empty (or let frontend call `PATCH /api/v1/profile/studio`).

---

### 4.3 Module 3 — Custom Album Cover (P1)

Replaces `localStorage` base64 cover storage in `src/lib/album-cover.ts`.

#### `PATCH /api/v1/album/{albumId}/cover` (Auth: Owner)
Sets an existing photo in the album as cover (or resets to default when `photoId` is `null`).
- **Request Body:**
```json
{
  "photoId": "uuid-or-null"
}
```
- **Validation:** If non-null, `photoId` must exist, belong to `albumId`, and not be deleted (`404 COVER_PHOTO_NOT_FOUND` otherwise).
- **Response `200 OK`:** Returns updated `AlbumResponseDTO` (with resolved `coverThumbnailUrl`).

#### `POST /api/v1/album/{albumId}/cover/presign` (Auth: Owner)
Generates a presigned R2/S3 `PUT` URL to upload a custom cover image directly from PC (not added as a selectable wedding photo).
- **Request Body:**
```json
{
  "originalFileName": "cover.webp",
  "mimeType": "image/webp",
  "fileSize": 324112
}
```
- **Validation:** Same MIME (`image/jpeg|jpg|webp|png`) & max size (`5 MB`) rules as photos.
- **Response `200 OK`:**
```json
{
  "albumId": "uuid",
  "coverKey": "covers/{albumId}/{uuid}.webp",
  "uploadUrl": "https://r2-presigned-put-url..."
}
```

#### `POST /api/v1/album/{albumId}/cover/confirm` (Auth: Owner)
Confirms the direct upload finished, saves `coverKey` on album, deletes old custom cover object if any (optional async cleanup), and returns resolved `coverThumbnailUrl`.
- **Request Body:**
```json
{
  "coverKey": "covers/{albumId}/{uuid}.webp"
}
```
- **Response `200 OK`:** Returns updated `AlbumResponseDTO`.

---

### 4.4 Module 4 — Photo Folders / Categories & Reorder (P1)

Replaces `src/hooks/useAlbumFolders.ts` (`localStorage`).

#### `AlbumFolderDTO`
```json
{
  "id": "uuid",
  "albumId": "uuid",
  "name": "Haldi",
  "sortOrder": 1,
  "photoCount": 120,
  "createdAt": "2026-12-01T10:20:00Z"
}
```

#### `GET /api/v1/album/{albumId}/folders` (Auth: Owner)
Returns folders sorted by `sortOrder ASC, createdAt ASC`.
- **Response `200 OK`:** `AlbumFolderDTO[]`

#### `POST /api/v1/album/{albumId}/folders` (Auth: Owner)
Creates a new folder at the end (`sortOrder = max + 1`).
- **Request Body:**
```json
{
  "name": "Haldi"
}
```
- **Validation:** Required, trimmed, 1–60 chars, case-insensitive unique within `albumId` (`409 FOLDER_ALREADY_EXISTS`).
- **Response `201 Created`:** `AlbumFolderDTO`

#### `PATCH /api/v1/album/{albumId}/folders/{folderId}` (Auth: Owner) *(Recommended for rename)*
- **Request Body:** `{ "name": "Haldi Ceremony" }`
- **Response `200 OK`:** `AlbumFolderDTO`

#### `DELETE /api/v1/album/{albumId}/folders/{folderId}` (Auth: Owner)
Deletes folder **without deleting photos**: set `photos.folder_id = NULL` for all photos in that folder.
- **Response `200 OK`:**
```json
{
  "message": "Folder removed; photos kept in album.",
  "success": true
}
```

#### `PATCH /api/v1/album/{albumId}/folders/reorder` (Auth: Owner)
Persists left/right button & drag-and-drop order.
- **Request Body:**
```json
{
  "orderedFolderIds": ["uuid-prewedding", "uuid-haldi", "uuid-mehandi", "uuid-wedding"]
}
```
- **Validation:** All IDs must belong to `albumId`. Update `sortOrder` = array index (`0, 1, 2, ...`).
- **Response `200 OK`:** Reordered `AlbumFolderDTO[]`

#### `PATCH /api/v1/photos/move-batch` (Auth: Owner)
Moves one or more photos into a folder (or `null` for Uncategorized).
- **Request Body:**
```json
{
  "albumId": "uuid",
  "photoIds": ["uuid-1", "uuid-2", "uuid-3"],
  "folderId": "uuid-or-null"
}
```
- **Validation:** Max `500` IDs per call. If `folderId != null`, verify folder belongs to `albumId`. Also update/resolve `relativePath`/`folderPath` in `selected-export` so Auto-Copy creates matching folders on PC.
- **Response `200 OK`:**
```json
{
  "message": "Moved 3 photos.",
  "movedCount": 3
}
```

> **Presign upload auto-folder rule:** During `POST /api/v1/photos/presign-batch`, if a file has `relativePath` like `"Haldi/DSC_0142.JPG"`, automatically find-or-create the folder `"Haldi"` in that album and assign `photo.folder_id`! This keeps folder-drag uploads working seamlessly.

---

### 4.5 Module 5 — Auth Session & Password Reset (P2)

#### `GET /api/v1/auth/me` (Auth)
Verifies active session and returns fresh user data (so frontend doesn't trust stale `localStorage` user/role/credits).
- **Response `200 OK`:**
```json
{
  "id": "uuid",
  "name": "Royal Lens Studio",
  "email": "studio@example.com",
  "role": "PHOTOGRAPHER",
  "active": true,
  "creditBalance": 1250,
  "maxAlbums": 50,
  "maxStorageMb": 10240,
  "planExpiresAt": "2027-01-01T00:00:00Z"
}
```

#### `POST /api/v1/auth/forgot-password` (Public, Rate-limited)
Always return generic `200 OK` (do not leak whether email exists).
- **Request Body:** `{ "email": "studio@example.com" }`
- **Response `200 OK`:**
```json
{
  "message": "If an account exists for this email, a password reset link has been sent.",
  "success": true
}
```

#### `POST /api/v1/auth/reset-password` (Public)
- **Request Body:**
```json
{
  "token": "opaque-reset-token",
  "newPassword": "NewPassword@123"
}
```
- **Validation:** Same password policy as signup (`6–20` chars, 1 uppercase, 1 digit, 1 special `@$!%*?&`).
- **Response `200 OK`:** `{ "message": "Password reset successfully.", "success": true }`

---

### 4.6 Module 6 — Optional Enhancements (P2)

- **Public Client Bulk ZIP Download:** `GET /api/v1/album/share/public/{token}/download-zip?photoIds=...` — streams a ZIP or returns a short-lived signed R2/S3 ZIP URL (only if `allowDownload == true`).
- **Notification on Final Submit:** Inside existing `POST /api/v1/album/share/public/{token}/submit`, trigger async Email (and optional WhatsApp template) to the album owner photographer.
- **Public Route Safety Check:** Ensure `PATCH /api/v1/album/share/public/{token}/photos/{photoId}/select` **strictly rejects** `APPROVED` / `REJECTED` (only accepts `SELECT` or `PENDING`) and enforces `comment.length() <= 300`.

---

## 5. Spring Boot 3 DTOs (Java 21 Records)

```java
// ---- Album Updates ----
public record AlbumRequestDTO(
    @NotBlank @Size(max = 120) String title,
    @Size(max = 120) String clientName,
    @Min(1) Integer maxSelectionLimit,
    @Size(max = 60) String weddingDate,
    @Size(max = 300) String romanticNote,
    @Size(max = 100) String studioName,
    @Size(max = 30) String studioWhatsapp,
    @Size(max = 150) String studioInstagram
) {}

public record AlbumFolderDTO(
    UUID id,
    UUID albumId,
    String name,
    int sortOrder,
    long photoCount,
    Instant createdAt
) {}

// ---- Studio Profile ----
public record StudioProfileDTO(
    @Size(max = 100) String studioName,
    @Size(max = 30) String studioWhatsapp,
    @Size(max = 150) String studioInstagram
) {}

// ---- Album Cover ----
public record SetAlbumCoverRequestDTO(UUID photoId) {}

public record CoverPresignRequestDTO(
    @NotBlank @Size(max = 255) String originalFileName,
    @NotBlank String mimeType,
    @Positive @Max(5 * 1024 * 1024) long fileSize
) {}

public record CoverPresignResponseDTO(UUID albumId, String coverKey, String uploadUrl) {}

public record CoverConfirmRequestDTO(@NotBlank String coverKey) {}

// ---- Folders ----
public record CreateFolderRequestDTO(@NotBlank @Size(max = 60) String name) {}

public record ReorderFoldersRequestDTO(@NotEmpty List<UUID> orderedFolderIds) {}

public record MovePhotosBatchRequestDTO(
    @NotNull UUID albumId,
    @NotEmpty @Size(max = 500) List<UUID> photoIds,
    UUID folderId // null = Uncategorized
) {}

public record MovePhotosBatchResponseDTO(String message, int movedCount) {}

// ---- Wallet & Credits ----
public record CreditPackDTO(
    String id,
    String name,
    String badge,
    int priceInr,
    int credits,
    String perPhotoRate,
    String description,
    boolean active,
    int sortOrder
) {}

public record WalletTransactionDTO(
    UUID id,
    String type,
    int amount,
    int balanceAfter,
    UUID albumId,
    String albumTitle,
    String packId,
    String note,
    UUID createdBy,
    Instant createdAt
) {}

public record WalletResponseDTO(
    int balance,
    long totalCredited,
    long totalUsed,
    Page<WalletTransactionDTO> transactions
) {}

public record AdminCreditTopUpRequestDTO(
    @NotNull Integer amount, // validate != 0 in service layer
    String packId,
    @Size(max = 300) String note
) {}

public record AdminCreditTopUpResponseDTO(
    UUID userId,
    int previousBalance,
    int amountAdded,
    int newBalance,
    UUID transactionId,
    Instant createdAt
) {}

public record AcceptAlbumResponseDTO(
    UUID albumId,
    boolean accepted,
    Instant acceptedAt,
    long selectedCount,
    int alreadyCharged,
    int deducted,
    int totalCreditsCharged,
    int remainingBalance
) {}

// ---- Auth ----
public record MeResponseDTO(
    UUID id,
    String name,
    String email,
    String role,
    boolean active,
    int creditBalance,
    int maxAlbums,
    long maxStorageMb,
    Instant planExpiresAt
) {}

public record ForgotPasswordRequestDTO(@NotBlank @Email String email) {}

public record ResetPasswordRequestDTO(
    @NotBlank String token,
    @NotBlank @Size(min = 6, max = 20)
    @Pattern(regexp = "^(?=.*[A-Z])(?=.*\\d)(?=.*[@$!%*?&]).+$")
    String newPassword
) {}
```

---

## 6. Suggested PostgreSQL Schema Additions (Flyway / Liquibase)

```sql
-- 1. Users table additions
ALTER TABLE users
  ADD COLUMN IF NOT EXISTS credit_balance INT NOT NULL DEFAULT 300 CHECK (credit_balance >= 0),
  ADD COLUMN IF NOT EXISTS studio_name VARCHAR(100),
  ADD COLUMN IF NOT EXISTS studio_whatsapp VARCHAR(30),
  ADD COLUMN IF NOT EXISTS studio_instagram VARCHAR(150);

-- 2. Albums table additions
ALTER TABLE albums
  ADD COLUMN IF NOT EXISTS client_name VARCHAR(120),
  ADD COLUMN IF NOT EXISTS wedding_date VARCHAR(60),
  ADD COLUMN IF NOT EXISTS romantic_note VARCHAR(300),
  ADD COLUMN IF NOT EXISTS studio_name VARCHAR(100),
  ADD COLUMN IF NOT EXISTS studio_whatsapp VARCHAR(30),
  ADD COLUMN IF NOT EXISTS studio_instagram VARCHAR(150),
  ADD COLUMN IF NOT EXISTS cover_photo_id UUID NULL,
  ADD COLUMN IF NOT EXISTS cover_object_key VARCHAR(512),
  ADD COLUMN IF NOT EXISTS accepted BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS accepted_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS credits_charged INT NOT NULL DEFAULT 0 CHECK (credits_charged >= 0);

-- 3. Album folders
CREATE TABLE IF NOT EXISTS album_folders (
  id UUID PRIMARY KEY,
  album_id UUID NOT NULL REFERENCES albums(id) ON DELETE CASCADE,
  name VARCHAR(60) NOT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_album_folders_name_ci
  ON album_folders (album_id, LOWER(name));
CREATE INDEX IF NOT EXISTS idx_album_folders_album_sort
  ON album_folders (album_id, sort_order);

-- 4. Photos table folder link
ALTER TABLE photos
  ADD COLUMN IF NOT EXISTS folder_id UUID NULL REFERENCES album_folders(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS idx_photos_album_folder
  ON photos (album_id, folder_id);

-- 5. Credit packs
CREATE TABLE IF NOT EXISTS credit_packs (
  id VARCHAR(40) PRIMARY KEY,
  name VARCHAR(80) NOT NULL,
  badge VARCHAR(40),
  price_inr INT NOT NULL,
  credits INT NOT NULL CHECK (credits > 0),
  per_photo_rate VARCHAR(60),
  description VARCHAR(300),
  active BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INT NOT NULL DEFAULT 0
);

-- 6. Wallet transactions ledger (immutable audit log)
CREATE TABLE IF NOT EXISTS wallet_transactions (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type VARCHAR(40) NOT NULL,
  amount INT NOT NULL,
  balance_after INT NOT NULL CHECK (balance_after >= 0),
  album_id UUID NULL REFERENCES albums(id) ON DELETE SET NULL,
  pack_id VARCHAR(40) NULL REFERENCES credit_packs(id),
  note VARCHAR(300),
  created_by UUID NULL REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_wallet_tx_user_created
  ON wallet_transactions (user_id, created_at DESC);

-- 7. Password reset tokens (store SHA-256 hash, never raw token)
CREATE TABLE IF NOT EXISTS password_reset_tokens (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash VARCHAR(64) NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  used_at TIMESTAMPTZ NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

---

## 7. Backend QA / Acceptance Checklist

- [ ] **Concurrency safe:** Two simultaneous `POST /api/v1/album/{id}/accept` calls do **not** double-deduct credits.
- [ ] **Reopen + Resubmit delta billing:** Select 100 → Submit → Accept (charges 100) → Reopen → Select 120 → Submit → Accept (charges **20**, total `creditsCharged = 120`).
- [ ] **Insufficient balance:** Accept returns `402`/`409 INSUFFICIENT_CREDITS` and leaves `accepted = false` & balance untouched (full rollback).
- [ ] **Tenant isolation:** Photographer A cannot call `/accept`, `/folders`, `/cover`, or `/move-batch` on Photographer B's album/photos (`403`/`404`).
- [ ] **Public gallery isolation:** `/share/public/{token}` returns story/branding/folders, never exposes `creditBalance`, `email`, or admin notes, and rejects `APPROVED`/`REJECTED` statuses.
- [ ] **Delete folder safety:** Deleting a folder keeps all photos inside the album (`folder_id = NULL`).
- [ ] **Export sync:** After moving photos into a folder via `/move-batch`, `GET /api/v1/photos/album/{id}/selected-export` returns the updated `folderPath` / `relativePath`.
- [ ] **CORS:** `app.cors.allowed-origins` allows production frontend origin with `credentials: true` and `PATCH`, `POST`, `GET`, `DELETE`, `OPTIONS`.
