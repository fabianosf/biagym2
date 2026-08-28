import { createClient } from '@supabase/supabase-js'

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() ?? ''
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() ?? ''

const PLACEHOLDER_MARKERS = [
  'SEU_PROJETO',
  'seu_projeto',
  'placeholder',
  'xxxxxxxxxxxx',
  'sua_anon_key',
  'sua_anon_key_aqui',
]

export function isSupabaseConfigured(): boolean {
  if (!supabaseUrl || !supabaseAnonKey) return false
  if (!supabaseUrl.includes('supabase.co')) return false

  const lowerUrl = supabaseUrl.toLowerCase()
  const lowerKey = supabaseAnonKey.toLowerCase()
  return !PLACEHOLDER_MARKERS.some(
    (marker) => lowerUrl.includes(marker.toLowerCase()) || lowerKey.includes(marker.toLowerCase()),
  )
}

export function isBrokenStorageUrl(url?: string | null): boolean {
  if (!url) return false
  const lower = url.toLowerCase()
  return PLACEHOLDER_MARKERS.some((marker) => lower.includes(marker.toLowerCase()))
}

export const supabase = createClient(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseAnonKey || 'placeholder',
)

export const BUCKETS = {
  VIDEOS: 'videos',
  IMAGES: 'images',
} as const

export function getPublicUrl(bucket: string, path: string): string {
  const { data } = supabase.storage.from(bucket).getPublicUrl(path)
  return data.publicUrl
}
