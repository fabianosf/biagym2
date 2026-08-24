import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn(
    '[BiaGym] Supabase não configurado. ' +
    'Defina VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY no .env do admin-web.'
  )
}

export const supabase = createClient(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseAnonKey || 'placeholder',
)

// Bucket names — crie esses buckets no painel do Supabase com política pública de leitura
export const BUCKETS = {
  VIDEOS: 'videos',
  IMAGES: 'images',
} as const

/** Retorna a URL pública de um arquivo no storage */
export function getPublicUrl(bucket: string, path: string): string {
  const { data } = supabase.storage.from(bucket).getPublicUrl(path)
  return data.publicUrl
}
