import { useState } from 'react'
import { AlertCircle } from 'lucide-react'

interface WorkoutVideoPlayerProps {
  url: string
  title?: string
  className?: string
}

function mediaErrorLabel(code: number | undefined): string {
  switch (code) {
    case MediaError.MEDIA_ERR_ABORTED:
      return 'reprodução cancelada'
    case MediaError.MEDIA_ERR_NETWORK:
      return 'erro de rede'
    case MediaError.MEDIA_ERR_DECODE:
      return 'formato inválido'
    case MediaError.MEDIA_ERR_SRC_NOT_SUPPORTED:
      return 'URL não suportada'
    default:
      return 'falha ao carregar'
  }
}

export function WorkoutVideoPlayer({ url, title, className = '' }: WorkoutVideoPlayerProps) {
  const [error, setError] = useState<string | null>(null)

  if (!url?.trim()) {
    return (
      <div className={`rounded-xl bg-gray-100 border border-gray-200 p-4 text-sm text-gray-500 ${className}`}>
        Vídeo não disponível.
      </div>
    )
  }

  if (error) {
    return (
      <div className={`rounded-xl bg-red-50 border border-red-200 p-4 ${className}`}>
        <div className="flex items-start gap-2 text-sm text-red-700">
          <AlertCircle size={16} className="flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Não foi possível reproduzir o vídeo</p>
            <p className="mt-1 break-all">{error}</p>
            <p className="mt-2 text-xs text-red-500 break-all">{url}</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <video
      key={url}
      src={url}
      controls
      playsInline
      preload="metadata"
      title={title}
      className={`w-full rounded-xl bg-black max-h-64 object-contain ${className}`}
      onError={(e) => {
        const el = e.currentTarget
        const code = el.error?.code
        setError(`[${code ?? '?'}] ${mediaErrorLabel(code)}`)
      }}
    />
  )
}
