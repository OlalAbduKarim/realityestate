import {
  IStorageService,
  PropertyImageRow,
  PropertyOperationDiagnostics,
  ServiceError,
  ServiceErrorCode,
  UploadPropertyImageOptions
} from '../types/api';
import { PersistedPropertyImage } from '../types/property';
import {
  generateUuid,
  getRequiredSupabaseClient,
  isSupabaseConfigured,
  PROPERTY_IMAGES_BUCKET
} from '../lib/supabase';

function extractSupabaseErrorInfo(err: unknown): {
  code?: string;
  message: string;
  details?: string;
  hint?: string;
  httpStatus?: number;
} {
  if (!err || typeof err !== 'object') {
    return { message: err ? String(err) : 'Unknown storage error' };
  }
  const obj = err as Record<string, unknown>;
  const rawStatus = obj.status ?? obj.statusCode;
  const parsedStatus =
    typeof rawStatus === 'number'
      ? rawStatus
      : typeof rawStatus === 'string' && /^\d+$/.test(rawStatus)
      ? Number(rawStatus)
      : undefined;

  return {
    code: obj.code ? String(obj.code) : undefined,
    message: obj.message ? String(obj.message) : 'Unknown storage error',
    details: obj.details ? String(obj.details) : undefined,
    hint: obj.hint ? String(obj.hint) : undefined,
    httpStatus: parsedStatus
  };
}

function logSafeStorageDiagnostics(diagnostics: PropertyOperationDiagnostics): void {
  console.error('[TygaEstates Diagnostics]', {
    operation: diagnostics.operation,
    supabaseCode: diagnostics.supabaseCode,
    supabaseMessage: diagnostics.supabaseMessage,
    supabaseDetails: diagnostics.supabaseDetails,
    supabaseHint: diagnostics.supabaseHint,
    httpStatus: diagnostics.httpStatus,
    propertyInserted: diagnostics.propertyInserted,
    imageUploadSucceeded: diagnostics.imageUploadSucceeded,
    imageMetadataInserted: diagnostics.imageMetadataInserted
  });
}

/**
 * Maximum number of photographs per property listing:
 * 1 Main Cover Image + up to 3 Additional Detail/Contact Images = 4 images total.
 */
export const MAX_PROPERTY_IMAGES_COUNT = 4;

/**
 * Allowed MIME types and extensions for property photographs.
 * Only JPEG, PNG, and WebP are accepted.
 */
export const ALLOWED_IMAGE_MIME_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp'
] as const;

export const ALLOWED_IMAGE_EXTENSIONS: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp'
};

/**
 * Sensible maximum client-side file size: 5 MB per photograph.
 */
export const MAX_PROPERTY_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

/**
 * Rejects any browser-local `blob:` URLs from being treated as permanent URLs.
 * Accepts permanent HTTP/HTTPS URLs and persistent compressed `data:image/...` URLs.
 */
export function isPermanentImageUrl(url: string): boolean {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.toLowerCase().startsWith('blob:')) return false;
  if (/^data:image\/(jpeg|jpg|png|webp);base64,/i.test(trimmed)) return true;
  return /^https?:\/\/.+/i.test(trimmed);
}

/**
 * Filters a string array of image URLs so that ONLY permanent URLs remain.
 * Never allows `blob:` URLs into persistent state.
 */
export function filterPermanentImageUrls(urls: string[]): string[] {
  if (!Array.isArray(urls)) return [];
  return urls
    .map((u) => (typeof u === 'string' ? u.trim() : ''))
    .filter(isPermanentImageUrl)
    .slice(0, MAX_PROPERTY_IMAGES_COUNT);
}

/**
 * Compresses and resizes an image File client-side into an optimized WebP File
 * (falling back to JPEG or original file if canvas/WebP is unavailable) so mobile
 * users experience fast property listing loads.
 */
export async function compressImageFileToWebpFile(
  file: File,
  maxDimension = 1600,
  quality = 0.82
): Promise<File> {
  if (
    typeof document === 'undefined' ||
    typeof URL === 'undefined' ||
    typeof HTMLCanvasElement === 'undefined'
  ) {
    return file;
  }

  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();

    const cleanup = () => {
      try {
        URL.revokeObjectURL(objectUrl);
      } catch {
        // Ignore cleanup errors
      }
    };

    img.onload = () => {
      try {
        let width = img.naturalWidth || img.width || 1200;
        let height = img.naturalHeight || img.height || 900;

        if (width > maxDimension || height > maxDimension) {
          if (width >= height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, width);
        canvas.height = Math.max(1, height);

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          cleanup();
          resolve(file);
          return;
        }

        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

        canvas.toBlob(
          (webpBlob) => {
            if (webpBlob && webpBlob.size > 0 && webpBlob.type === 'image/webp') {
              cleanup();
              const baseName = file.name.replace(/\.[^/.]+$/, '') || 'property-photo';
              const optimizedFile = new File([webpBlob], `${baseName}.webp`, {
                type: 'image/webp',
                lastModified: Date.now()
              });
              // Keep smaller result when original was already a tiny optimized WebP
              if (file.type === 'image/webp' && file.size <= optimizedFile.size) {
                resolve(file);
              } else {
                resolve(optimizedFile);
              }
              return;
            }

            // Fallback to JPEG compression if browser doesn't encode WebP
            canvas.toBlob(
              (jpegBlob) => {
                cleanup();
                if (jpegBlob && jpegBlob.size > 0 && jpegBlob.size < file.size) {
                  const baseName = file.name.replace(/\.[^/.]+$/, '') || 'property-photo';
                  resolve(
                    new File([jpegBlob], `${baseName}.jpg`, {
                      type: 'image/jpeg',
                      lastModified: Date.now()
                    })
                  );
                } else {
                  resolve(file);
                }
              },
              'image/jpeg',
              quality
            );
          },
          'image/webp',
          quality
        );
      } catch {
        cleanup();
        resolve(file);
      }
    };

    img.onerror = () => {
      cleanup();
      resolve(file);
    };

    img.src = objectUrl;
  });
}

/**
 * Compresses an image File in the browser using HTML5 Canvas into a compact,
 * persistent `data:image/jpeg;base64,...` string when needed.
 */
export async function compressImageFileToDataUrl(
  file: File,
  maxDimension = 1000,
  quality = 0.76
): Promise<string> {
  return new Promise((resolve, reject) => {
    if (typeof document === 'undefined' || typeof FileReader === 'undefined') {
      reject(new Error('Browser image compression is unavailable in this environment.'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error(`Unable to read image file "${file.name}".`));
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) {
        reject(new Error(`Empty image data for "${file.name}".`));
        return;
      }

      const img = new Image();
      img.onload = () => {
        try {
          let width = img.naturalWidth || img.width || 800;
          let height = img.naturalHeight || img.height || 600;

          if (width > maxDimension || height > maxDimension) {
            if (width >= height) {
              height = Math.round((height * maxDimension) / width);
              width = maxDimension;
            } else {
              width = Math.round((width * maxDimension) / height);
              height = maxDimension;
            }
          }

          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, width);
          canvas.height = Math.max(1, height);

          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(dataUrl);
            return;
          }

          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

          const compressed = canvas.toDataURL('image/jpeg', quality);
          resolve(compressed || dataUrl);
        } catch {
          resolve(dataUrl);
        }
      };
      img.onerror = () => resolve(dataUrl);
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Maps a database `property_images` row into the frontend `PersistedPropertyImage` model.
 * Columns in `public.property_images`:
 * `id`, `property_id`, `storage_path`, `public_url`, `sort_order`, `alt_text`, `created_at`
 */
export function mapRowToPersistedImage(
  row: PropertyImageRow,
  resolvePublicUrl: (storagePath: string) => string
): PersistedPropertyImage {
  const storagePath = row.storage_path || undefined;
  const rawUrl = row.public_url || row.url || row.image_url || '';
  const resolvedUrl =
    isPermanentImageUrl(rawUrl)
      ? rawUrl
      : storagePath
      ? resolvePublicUrl(storagePath)
      : '';

  const displayOrder =
    typeof row.sort_order === 'number'
      ? row.sort_order
      : typeof row.display_order === 'number'
      ? row.display_order
      : 0;

  return {
    id: row.id,
    propertyId: row.property_id,
    storagePath,
    url: resolvedUrl,
    displayOrder,
    altText: row.alt_text ?? row.caption ?? undefined,
    createdAt: row.created_at
  };
}

class StorageService implements IStorageService {
  public isConfigured(): boolean {
    return isSupabaseConfigured();
  }

  /**
   * Validates that a File is a supported photograph (JPEG, PNG, or WebP)
   * and within the 5 MB client-side size limit.
   */
  public validatePropertyImageFile(file: File): void {
    if (!file) {
      throw new ServiceError('No image file provided.', 'INVALID_FILE_TYPE', 400);
    }

    const mimeType = (file.type || '').toLowerCase();
    const extensionMatch = file.name.toLowerCase().match(/\.(jpe?g|png|webp)$/);
    const isMimeAllowed = (ALLOWED_IMAGE_MIME_TYPES as readonly string[]).includes(mimeType);

    if (!isMimeAllowed && !extensionMatch) {
      throw new ServiceError(
        `Unsupported file format for "${file.name}". Please upload JPEG (.jpg), PNG (.png), or WebP (.webp) photographs only.`,
        'INVALID_FILE_TYPE',
        400
      );
    }

    if (file.size <= 0) {
      throw new ServiceError(
        `The selected file "${file.name}" is empty (0 bytes).`,
        'INVALID_FILE_TYPE',
        400
      );
    }

    if (file.size > MAX_PROPERTY_IMAGE_BYTES) {
      const sizeMb = (file.size / (1024 * 1024)).toFixed(2);
      throw new ServiceError(
        `"${file.name}" (${sizeMb} MB) exceeds the 5 MB maximum photograph size.`,
        'FILE_TOO_LARGE',
        400
      );
    }
  }

  /**
   * Generates a unique, collision-resistant storage path:
   * `properties/{propertyId}/{uuid}.{extension}`
   * Never uses the original user filename as the storage path.
   */
  public buildPropertyImageStoragePath(propertyId: string, file: File): string {
    const cleanPropertyId = propertyId.trim().replace(/[^a-zA-Z0-9_-]/g, '');
    if (!cleanPropertyId) {
      throw new ServiceError(
        'A valid property ID is required before generating a storage path.',
        'VALIDATION_ERROR',
        400
      );
    }

    const mimeType = (file.type || '').toLowerCase();
    let extension = ALLOWED_IMAGE_EXTENSIONS[mimeType];

    if (!extension) {
      const extMatch = file.name.toLowerCase().match(/\.(jpe?g|png|webp)$/);
      if (extMatch) {
        extension = extMatch[1] === 'jpeg' ? 'jpg' : extMatch[1];
      } else {
        extension = 'jpg';
      }
    }

    const imageUuid = generateUuid();
    return `properties/${cleanPropertyId}/${imageUuid}.${extension}`;
  }

  /**
   * Resolves a permanent public URL from a Supabase Storage object path.
   */
  public getPropertyImageUrl(path: string): string {
    if (!path) return '';
    if (isPermanentImageUrl(path)) {
      return path;
    }

    const client = getRequiredSupabaseClient();
    const cleanPath = path.replace(/^\/+/, '');
    const { data } = client.storage.from(PROPERTY_IMAGES_BUCKET).getPublicUrl(cleanPath);
    return data.publicUrl;
  }

  /**
   * Inserts or updates a `property_images` row in Supabase PostgreSQL.
   */
  private async insertPropertyImageRow(params: {
    id: string;
    propertyId: string;
    storagePath: string;
    publicUrl: string;
    displayOrder: number;
    altText?: string | null;
    imageUploadSucceeded?: boolean;
  }): Promise<PropertyImageRow> {
    const client = getRequiredSupabaseClient();

    const payload = {
      id: params.id,
      property_id: params.propertyId,
      storage_path: params.storagePath,
      public_url: params.publicUrl,
      sort_order: params.displayOrder,
      alt_text: params.altText ?? null
    };

    const { data, error } = await client
      .from('property_images')
      .upsert(payload, { onConflict: 'id' })
      .select('*')
      .single();

    if (error || !data) {
      const info = extractSupabaseErrorInfo(error);
      const diagnostics: PropertyOperationDiagnostics = {
        operation: 'property_images.insert',
        supabaseCode: info.code,
        supabaseMessage: info.message,
        supabaseDetails: info.details,
        supabaseHint: info.hint,
        httpStatus: info.httpStatus ?? 500,
        propertyInserted: true,
        imageUploadSucceeded: params.imageUploadSucceeded ?? true,
        imageMetadataInserted: false
      };
      logSafeStorageDiagnostics(diagnostics);

      const lower = info.message.toLowerCase();
      const isAuthOrRls =
        info.code === '42501' ||
        lower.includes('row-level security') ||
        lower.includes('permission denied');
      const errorCode: ServiceErrorCode = isAuthOrRls ? 'FORBIDDEN' : 'UPLOAD_FAILED';
      const userMessage = isAuthOrRls
        ? 'The photo uploaded, but database security rules blocked saving the image record (code 42501). Please ensure your account is signed in and confirmed.'
        : `Unable to save image record to database${info.code ? ` (code ${info.code})` : ''}: ${info.message}`;

      throw new ServiceError(
        userMessage,
        errorCode,
        diagnostics.httpStatus,
        undefined,
        diagnostics
      );
    }

    return data as PropertyImageRow;
  }

  /**
   * Compresses & resizes a single property image to WebP client-side, uploads it to
   * Supabase Storage (`property-images` bucket) using `properties/{propertyId}/{uuid}.{extension}`,
   * and records metadata in `public.property_images`.
   */
  public async uploadPropertyImage(
    file: File,
    propertyId: string,
    options: UploadPropertyImageOptions = {}
  ): Promise<PersistedPropertyImage> {
    this.validatePropertyImageFile(file);

    if (!propertyId || !propertyId.trim()) {
      throw new ServiceError(
        'Cannot upload property image before a valid property ID is assigned.',
        'VALIDATION_ERROR',
        400
      );
    }

    const client = getRequiredSupabaseClient();
    const { data: sessionData, error: sessionErr } = await client.auth.getSession();
    if (sessionErr || !sessionData.session?.user?.id) {
      const info = extractSupabaseErrorInfo(sessionErr || { message: 'No active session' });
      const diagnostics: PropertyOperationDiagnostics = {
        operation: 'auth.getSession (before storage.upload)',
        supabaseCode: info.code,
        supabaseMessage: info.message,
        httpStatus: 401,
        propertyInserted: true,
        imageUploadSucceeded: false,
        imageMetadataInserted: false
      };
      logSafeStorageDiagnostics(diagnostics);
      throw new ServiceError(
        'Your session expired before uploading photographs. Your property record was saved; please sign in again and retry the photo upload.',
        'SESSION_EXPIRED',
        401,
        undefined,
        diagnostics
      );
    }

    options.onProgress?.(10);
    const optimizedFile = await compressImageFileToWebpFile(file);
    const primaryStoragePath = this.buildPropertyImageStoragePath(propertyId, optimizedFile);
    const displayOrder = options.displayOrder ?? 0;
    const altText = options.altText ?? file.name.replace(/\.[^/.]+$/, '');

    options.onProgress?.(30);

    const { error: uploadError } = await client.storage
      .from(PROPERTY_IMAGES_BUCKET)
      .upload(primaryStoragePath, optimizedFile, {
        cacheControl: '31536000',
        upsert: true,
        contentType: optimizedFile.type || 'image/webp'
      });

    if (uploadError) {
      const info = extractSupabaseErrorInfo(uploadError);
      const lower = info.message.toLowerCase();
      const isRls =
        info.httpStatus === 403 ||
        lower.includes('row-level security') ||
        lower.includes('accessdenied') ||
        lower.includes('permission');

      const diagnostics: PropertyOperationDiagnostics = {
        operation: `storage.upload (${PROPERTY_IMAGES_BUCKET})`,
        supabaseCode: info.code,
        supabaseMessage: info.message,
        supabaseDetails: info.details,
        supabaseHint: info.hint,
        httpStatus: info.httpStatus ?? (isRls ? 403 : 500),
        propertyInserted: true,
        imageUploadSucceeded: false,
        imageMetadataInserted: false
      };
      logSafeStorageDiagnostics(diagnostics);

      throw new ServiceError(
        isRls
          ? `Photo upload for "${file.name}" was blocked by Supabase Storage permissions (bucket "${PROPERTY_IMAGES_BUCKET}"). Your property details were saved, and you can retry after storage permissions allow authenticated uploads.`
          : `Failed to upload "${file.name}" to storage${info.code ? ` (${info.code})` : ''}: ${info.message}`,
        isRls ? 'FORBIDDEN' : 'UPLOAD_FAILED',
        diagnostics.httpStatus,
        undefined,
        diagnostics
      );
    }

    const resolvedPublicUrl = this.getPropertyImageUrl(primaryStoragePath);
    options.onProgress?.(65);

    const recordId = generateUuid();
    const dbRow = await this.insertPropertyImageRow({
      id: recordId,
      propertyId,
      storagePath: primaryStoragePath,
      publicUrl: resolvedPublicUrl,
      displayOrder,
      altText,
      imageUploadSucceeded: true
    });

    options.onProgress?.(100);
    return mapRowToPersistedImage(dbRow, (p) => this.getPropertyImageUrl(p));
  }

  /**
   * Sequentially uploads up to 4 files for a given property ID while preserving display order.
   */
  public async uploadPropertyImages(
    files: File[],
    propertyId: string,
    startOrder = 0,
    onFileProgress?: (fileIndex: number, progressPercent: number) => void
  ): Promise<PersistedPropertyImage[]> {
    if (!files.length) return [];

    const remainingSlots = Math.max(0, MAX_PROPERTY_IMAGES_COUNT - startOrder);
    const filesToUpload = files.slice(0, remainingSlots || MAX_PROPERTY_IMAGES_COUNT);

    // Validate all files upfront before starting network transfers
    filesToUpload.forEach((f) => this.validatePropertyImageFile(f));

    const uploadedRecords: PersistedPropertyImage[] = [];

    for (let index = 0; index < filesToUpload.length; index++) {
      const file = filesToUpload[index];
      const displayOrder = startOrder + index;
      const persisted = await this.uploadPropertyImage(file, propertyId, {
        displayOrder,
        onProgress: (percent) => onFileProgress?.(index, percent)
      });
      uploadedRecords.push(persisted);
    }

    return uploadedRecords;
  }

  /**
   * Deletes a property image from Supabase Storage (if `path` is a Storage object path)
   * and deletes its corresponding row from the `property_images` table.
   */
  public async deletePropertyImage(
    path: string,
    imageRecordId?: string,
    propertyId?: string
  ): Promise<void> {
    const client = getRequiredSupabaseClient();
    const cleanPath = (path || '').trim();

    // 1. Delete from Supabase Storage if a storage object path is present
    if (cleanPath && !/^https?:\/\//i.test(cleanPath) && !cleanPath.startsWith('data:')) {
      await client.storage
        .from(PROPERTY_IMAGES_BUCKET)
        .remove([cleanPath])
        .catch(() => {});
    }

    // 2. Delete from `property_images` database table
    if (imageRecordId) {
      try {
        await client.from('property_images').delete().eq('id', imageRecordId);
      } catch {
        // Ignore cleanup errors
      }
    } else if (cleanPath) {
      try {
        let query = client.from('property_images').delete().eq('storage_path', cleanPath);
        if (propertyId) {
          query = query.eq('property_id', propertyId);
        }
        await query;
      } catch {
        // Ignore cleanup errors
      }
    }
  }

  /**
   * Fetches ordered `PersistedPropertyImage` records for a property from `property_images`.
   */
  public async getPropertyImages(propertyId: string): Promise<PersistedPropertyImage[]> {
    if (!propertyId) return [];
    const client = getRequiredSupabaseClient();

    const { data, error } = await client
      .from('property_images')
      .select('*')
      .eq('property_id', propertyId)
      .order('sort_order', { ascending: true });

    if (error || !data) {
      return [];
    }

    const mapped = (data as PropertyImageRow[])
      .map((row) => mapRowToPersistedImage(row, (p) => this.getPropertyImageUrl(p)))
      .filter((img) => isPermanentImageUrl(img.url));

    return mapped
      .sort((a, b) => a.displayOrder - b.displayOrder)
      .slice(0, MAX_PROPERTY_IMAGES_COUNT);
  }

  /**
   * Persists external/uploaded permanent image URLs in `property_images`.
   */
  public async savePropertyImageRecords(
    propertyId: string,
    images: PersistedPropertyImage[]
  ): Promise<PersistedPropertyImage[]> {
    const validImages = images
      .filter((img) => isPermanentImageUrl(img.url))
      .slice(0, MAX_PROPERTY_IMAGES_COUNT);
    if (validImages.length === 0) return [];

    const saved: PersistedPropertyImage[] = [];

    for (let idx = 0; idx < validImages.length; idx++) {
      const img = validImages[idx];
      const dbRow = await this.insertPropertyImageRow({
        id: img.id && /^[0-9a-f-]{36}$/i.test(img.id) ? img.id : generateUuid(),
        propertyId,
        storagePath: img.storagePath || `properties/${propertyId}/image-${idx + 1}`,
        publicUrl: img.url,
        displayOrder: idx,
        altText: img.altText ?? null,
        imageUploadSucceeded: true
      });
      saved.push(mapRowToPersistedImage(dbRow, (p) => this.getPropertyImageUrl(p)));
    }

    return saved;
  }

  /**
   * Updates `sort_order` in `property_images` to match `orderedImageIds`.
   */
  public async reorderPropertyImages(
    propertyId: string,
    orderedImageIds: string[]
  ): Promise<PersistedPropertyImage[]> {
    if (!propertyId || orderedImageIds.length === 0) return [];
    const client = getRequiredSupabaseClient();

    for (let index = 0; index < orderedImageIds.length; index++) {
      const imageId = orderedImageIds[index];
      try {
        await client
          .from('property_images')
          .update({ sort_order: index })
          .eq('id', imageId)
          .eq('property_id', propertyId);
      } catch {
        // Ignore update errors if row not found or blocked
      }
    }

    return this.getPropertyImages(propertyId);
  }
}

export const storageService = new StorageService();

export const uploadPropertyImage = (
  file: File,
  propertyId: string,
  options?: UploadPropertyImageOptions
): Promise<PersistedPropertyImage> =>
  storageService.uploadPropertyImage(file, propertyId, options);

export const deletePropertyImage = (
  path: string,
  imageRecordId?: string,
  propertyId?: string
): Promise<void> =>
  storageService.deletePropertyImage(path, imageRecordId, propertyId);

export const getPropertyImageUrl = (path: string): string =>
  storageService.getPropertyImageUrl(path);
