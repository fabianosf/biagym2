import { useState, useCallback } from 'react'
import { supabase, BUCKETS, getPublicUrl } from '../lib/supabase'

export type UploadKind = 'video' | 'image'

interface UploadState {
  progress: number      // 0–100
  uploading: boolean
  error: string | null
  url: string | null
}

const ACCEPT: Record<UploadKind, string> = {
  video: 'video/mp4,video/webm,video/ogg,video/quicktime',
  image: 'image/jpeg,image/png,image/webp,image/gif',
}

const MAX_SIZE: Record<UploadKind, number> = {
  video: 500 * 1024 * 1024,  // 500 MB
  image: 10  * 1024 * 1024,  //  10 MB
}

const BUCKET_FOR: Record<UploadKind, string> = {
  video: BUCKETS.VIDEOS,
  image: BUCKETS.IMAGES,
}

function sanitizeName(name: string): string {
  return name
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '') // strip accents
    .replace(/[^a-zA-Z0-9._-]/g, '-')
    .toLowerCase()
}

export function useSupabaseUpload(kind: UploadKind, folder = '') {
  const [state, setState] = useState<UploadState>({
    progress: 0,
    uploading: false,
    error: null,
    url: null,
  })

  const acceptTypes = ACCEPT[kind]
  const maxBytes = MAX_SIZE[kind]
  const bucket = BUCKET_FOR[kind]

  const upload = useCallback(async (file: File): Promise<string | null> => {
    // Client-side validation
    if (!acceptTypes.split(',').some((t) => file.type.match(t.replace('*', '.*')))) {
      setState((s) => ({ ...s, error: `Tipo de arquivo inválido (${file.type})` }))
      return null
    }
    if (file.size > maxBytes) {
      setState((s) => ({
        ...s,
        error: `Arquivo muito grande (máx ${Math.round(maxBytes / 1024 / 1024)} MB)`,
      }))
      return null
    }

    const timestamp = Date.now()
    const safe = sanitizeName(file.name)
    const path = folder ? `${folder}/${timestamp}-${safe}` : `${timestamp}-${safe}`

    setState({ progress: 0, uploading: true, error: null, url: null })

    const { error: uploadError } = await supabase.storage
      .from(bucket)
      .upload(path, file, {
        cacheControl: '3600',
        upsert: false,
        // Simulate progress since Supabase JS v2 doesn't expose upload progress natively
      })

    if (uploadError) {
      setState((s) => ({
        ...s,
        uploading: false,
        error: uploadError.message || 'Erro ao fazer upload',
      }))
      return null
    }

    const publicUrl = getPublicUrl(bucket, path)
    setState({ progress: 100, uploading: false, error: null, url: publicUrl })
    return publicUrl
  }, [bucket, folder, acceptTypes, maxBytes])

  const reset = useCallback(() => {
    setState({ progress: 0, uploading: false, error: null, url: null })
  }, [])

  return { ...state, upload, reset, acceptTypes }
}
