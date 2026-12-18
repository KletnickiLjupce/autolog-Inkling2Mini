/**
 * File storage.
 *
 * When Supabase is configured, files are uploaded to Supabase Storage and the
 * public URL is returned. Otherwise (local demo mode) files stay as data URLs.
 */

import { supabase, isSupabaseConfigured } from './supabase'

export type StorageBucket = 'vehicle-photos' | 'attachments' | 'documents'

async function getUserId(): Promise<string | null> {
  if (!supabase) return null
  const { data } = await supabase.auth.getUser()
  return data.user?.id ?? null
}

/**
 * Upload a file to Supabase Storage under {user_id}/{path}.
 * Returns the public URL, or null if upload failed / not configured.
 */
export async function uploadToStorage(
  bucket: StorageBucket,
  path: string,
  file: File | Blob,
  contentType?: string
): Promise<string | null> {
  if (!isSupabaseConfigured || !supabase) return null
  try {
    const userId = await getUserId()
    if (!userId) return null
    const filePath = `${userId}/${path}`
    const { error } = await supabase.storage.from(bucket).upload(filePath, file, {
      contentType: contentType ?? (file instanceof Blob ? file.type : undefined),
      upsert: true,
    })
    if (error) {
      console.warn('Storage upload failed', error)
      return null
    }
    const { data } = supabase.storage.from(bucket).getPublicUrl(filePath)
    return data.publicUrl ?? null
  } catch (e) {
    console.warn('Storage upload error', e)
    return null
  }
}

/** Delete a file from Supabase Storage by public URL or path. */
export async function deleteFromStorage(bucket: StorageBucket, pathOrUrl: string): Promise<void> {
  if (!isSupabaseConfigured || !supabase) return
  try {
    const userId = await getUserId()
    if (!userId) return
    // Strip the public URL prefix if a full URL was passed
    const marker = `/${bucket}/`
    const idx = pathOrUrl.indexOf(marker)
    const filePath = idx >= 0 ? pathOrUrl.slice(idx + marker.length) : pathOrUrl
    await supabase.storage.from(bucket).remove([filePath])
  } catch (e) {
    console.warn('Storage delete error', e)
  }
}

/** Upload a compressed image (data URL → Blob → Storage). Returns public URL or null. */
export async function uploadImageToStorage(bucket: StorageBucket, path: string, dataUrl: string): Promise<string | null> {
  if (!isSupabaseConfigured || !supabase) return null
  try {
    const res = await fetch(dataUrl)
    const blob = await res.blob()
    return await uploadToStorage(bucket, path, blob, 'image/jpeg')
  } catch (e) {
    console.warn('Image upload error', e)
    return null
  }
}
