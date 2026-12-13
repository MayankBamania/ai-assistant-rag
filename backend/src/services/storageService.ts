import { randomUUID } from 'crypto';
import { supabaseClient } from '../db/supabase';

const BUCKET_NAME = process.env.SUPABASE_STORAGE_BUCKET || 'lecture-videos';

/**
 * Uploads a video buffer to Supabase Storage and returns the public URL.
 *
 * Storage path: <courseId>/<uuid>.<ext>
 * The UUID ensures no collisions and no path re-use across retries.
 *
 * Requires the bucket to exist and be public. Create it via Supabase Dashboard:
 *   Storage → New bucket → "lecture-videos" → enable Public bucket.
 *
 * Throws if the upload fails.
 */
export async function uploadVideo(
  buffer: Buffer,
  courseId: string,
  mimeType: string,
): Promise<string> {
  // Derive file extension from MIME type (video/mp4 → mp4, video/webm → webm)
  const ext = mimeType.split('/')[1]?.split(';')[0] || 'mp4';
  const storagePath = `${courseId}/${randomUUID()}.${ext}`;

  const { error } = await supabaseClient.storage
    .from(BUCKET_NAME)
    .upload(storagePath, buffer, {
      contentType: mimeType,
      upsert: false,
    });

  if (error) {
    throw new Error(`Supabase Storage upload failed: ${error.message}`);
  }

  // getPublicUrl is synchronous and always returns a URL for public buckets
  const { data } = supabaseClient.storage
    .from(BUCKET_NAME)
    .getPublicUrl(storagePath);

  return data.publicUrl;
}

/**
 * Deletes a video from Supabase Storage by its full public URL.
 * Extracts the storage path from the URL and removes the object.
 * Errors are logged but not thrown — deletion is best-effort.
 */
export async function deleteVideo(publicUrl: string): Promise<void> {
  try {
    // URL format: https://<project>.supabase.co/storage/v1/object/public/<bucket>/<path>
    const marker = `/object/public/${BUCKET_NAME}/`;
    const idx = publicUrl.indexOf(marker);
    if (idx === -1) return;

    const storagePath = publicUrl.slice(idx + marker.length);
    await supabaseClient.storage.from(BUCKET_NAME).remove([storagePath]);
  } catch (err) {
    console.error('[storageService] deleteVideo error:', err);
  }
}
