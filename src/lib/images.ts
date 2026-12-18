import { isSupabaseConfigured } from './supabase'
import { uploadImageToStorage, uploadToStorage, type StorageBucket } from './storage'
import { uid } from './utils'

/** Compress an image file to a JPEG data URL (max width 1200px, quality 0.72) */
export function compressImage(file: File, maxWidth = 1200, quality = 0.72): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Could not read image'))
    reader.onload = () => {
      const img = new Image()
      img.onload = () => {
        try {
          let { width, height } = img
          if (width > maxWidth) {
            height = Math.round((height * maxWidth) / width)
            width = maxWidth
          }
          const canvas = document.createElement('canvas')
          canvas.width = width
          canvas.height = height
          const ctx = canvas.getContext('2d')
          if (!ctx) return reject(new Error('Canvas not supported'))
          ctx.drawImage(img, 0, 0, width, height)
          resolve(canvas.toDataURL('image/jpeg', quality))
        } catch (e) {
          reject(e)
        }
      }
      img.onerror = () => reject(new Error('Could not load image'))
      img.src = reader.result as string
    }
    reader.readAsDataURL(file)
  })
}

/** Read a file as a data URL (used for non-image attachments) */
export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Could not read file'))
    reader.onload = () => resolve(reader.result as string)
    reader.readAsDataURL(file)
  })
}

const uniquePath = (name: string) => {
  const ext = name.includes('.') ? name.split('.').pop()!.toLowerCase() : 'bin'
  return `${Date.now().toString(36)}-${uid()}.${ext}`
}

/**
 * Build a URL + metadata for an attachment file.
 *
 * - Images: compressed to JPEG. When Supabase is configured the compressed
 *   image is uploaded to Storage and the public URL is returned; otherwise a
 *   data URL is returned (local demo mode).
 * - PDFs / other files: uploaded to Storage when configured (public URL);
 *   otherwise metadata-only (dataUrl: null) since localStorage can't hold them.
 */
export async function makeAttachment(
  file: File,
  bucket: StorageBucket = 'attachments'
): Promise<{ name: string; type: string; size: number; dataUrl: string | null }> {
  if (file.type.startsWith('image/')) {
    try {
      const dataUrl = await compressImage(file, 1000, 0.7)
      if (isSupabaseConfigured) {
        const url = await uploadImageToStorage(bucket, uniquePath(file.name), dataUrl)
        if (url) return { name: file.name, type: file.type, size: file.size, dataUrl: url }
      }
      return { name: file.name, type: file.type, size: file.size, dataUrl }
    } catch {
      return { name: file.name, type: file.type, size: file.size, dataUrl: null }
    }
  }
  // PDFs / other files
  if (isSupabaseConfigured) {
    const url = await uploadToStorage(bucket, uniquePath(file.name), file, file.type)
    if (url) return { name: file.name, type: file.type || 'application/pdf', size: file.size, dataUrl: url }
  }
  return { name: file.name, type: file.type || 'application/pdf', size: file.size, dataUrl: null }
}

/**
 * Compress a vehicle photo. When Supabase is configured the image is uploaded
 * to Storage and the public URL is returned; otherwise a data URL is returned.
 */
export async function compressPhoto(file: File): Promise<string | null> {
  try {
    const dataUrl = await compressImage(file, 1200, 0.72)
    if (isSupabaseConfigured) {
      const url = await uploadImageToStorage('vehicle-photos', uniquePath(file.name), dataUrl)
      if (url) return url
    }
    return dataUrl
  } catch {
    return null
  }
}

/** Upload a document file (PDF etc.). Returns the public URL, or null. */
export async function uploadDocumentFile(file: File): Promise<{ fileName: string; fileSize: number; fileDataUrl: string | null }> {
  if (isSupabaseConfigured) {
    const url = await uploadToStorage('documents', uniquePath(file.name), file, file.type)
    if (url) return { fileName: file.name, fileSize: file.size, fileDataUrl: url }
  }
  // Local demo mode: store images as data URLs (PDFs are metadata-only)
  if (file.type.startsWith('image/')) {
    try {
      const dataUrl = await compressImage(file, 1000, 0.7)
      return { fileName: file.name, fileSize: file.size, fileDataUrl: dataUrl }
    } catch {
      return { fileName: file.name, fileSize: file.size, fileDataUrl: null }
    }
  }
  return { fileName: file.name, fileSize: file.size, fileDataUrl: null }
}
