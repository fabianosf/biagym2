import { useState, useCallback } from 'react'
import api from '../services/api'
import { supabase, BUCKETS, getPublicUrl, isSupabaseConfigured } from '../lib/supabase'

export type UploadKind = 'video' | 'image'

interface UploadState {
  progress: number
  uploading: boolean
  error: string | null
  url: string | null
}

const ACCEPT: Record<UploadKind, string> = {
  video: 'video/mp4,video/webm,video/ogg,video/quicktime',
  image: 'image/jpeg,image/png,image/webp,image/gif',
}

const MAX_SIZE: Record<UploadKind, number> = {
  video: 512 * 1024 * 1024,
  image: 10 * 1024 * 1024,
}

const BUCKET_FOR: Record<UploadKind, string> = {
  video: BUCKETS.VIDEOS,
  image: BUCKETS.IMAGES,
}

function sanitizeName(name: string): string {
  return name
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9._-]/g, '-')
    .toLowerCase()
}

async function uploadToBackend(file: File, folder: string): Promise<string> {
  const formData = new FormData()
  formData.append('file', file)
  formData.append('folder', folder || 'uploads')

  const { data } = await api.post<{ url: string }>('/media/upload/', formData, {
    timeout: 900000, headers: { 'Content-Type': 'multipart/form-data' },
  })

  return data.url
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
  const useSupabase = isSupabaseConfigured()

  const upload = useCallback(async (file: File): Promise<string | null> => {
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

    setState({ progress: 10, uploading: true, error: null, url: null })

    try {
      const { data: config } = await api.get<{commercial_mode:boolean}>('/commercial/config/')
      if (!useSupabase || config.commercial_mode) {
        const publicUrl = await uploadToBackend(file, folder)
        setState({ progress: 100, uploading: false, error: null, url: publicUrl })
        return publicUrl
      }

      const timestamp = Date.now()
      const safe = sanitizeName(file.name)
      const path = folder ? `${folder}/${timestamp}-${safe}` : `${timestamp}-${safe}`

      const { error: uploadError } = await supabase.storage
        .from(bucket)
        .upload(path, file, {
          cacheControl: '3600',
          upsert: false,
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
    } catch (err: unknown) {
      const message =
        (err as { readableMessage?: string; response?: { data?: { detail?: string } } }).readableMessage ??
        (err as { response?: { data?: { detail?: string } } }).response?.data?.detail ??
        'Erro ao fazer upload'
      setState((s) => ({ ...s, uploading: false, error: message }))
      return null
    }
  }, [bucket, folder, acceptTypes, maxBytes, useSupabase])

  const reset = useCallback(() => {
    setState({ progress: 0, uploading: false, error: null, url: null })
  }, [])

  return { ...state, upload, reset, acceptTypes, useSupabase }
}
