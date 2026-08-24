import { useRef, useState, DragEvent } from 'react'
import { Upload, X, Play, Image, Loader2, CheckCircle2, AlertCircle } from 'lucide-react'
import { useSupabaseUpload, UploadKind } from '../../hooks/useSupabaseUpload'

interface FileUploadProps {
  kind: UploadKind
  folder?: string
  value?: string           // current URL (e.g. from edit form)
  onChange: (url: string) => void
  label?: string
  hint?: string
  className?: string
}

export function FileUpload({
  kind,
  folder,
  value,
  onChange,
  label,
  hint,
  className = '',
}: FileUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)
  const { upload, uploading, progress, error, url: uploadedUrl, reset, acceptTypes } = useSupabaseUpload(kind, folder)

  // The "active" URL: newly uploaded takes priority over the prop value
  const activeUrl = uploadedUrl ?? value ?? null

  const handleFile = async (file: File) => {
    const result = await upload(file)
    if (result) onChange(result)
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) handleFile(file)
    e.target.value = ''
  }

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    setDragging(false)
    const file = e.dataTransfer.files?.[0]
    if (file) handleFile(file)
  }

  const handleClear = () => {
    reset()
    onChange('')
  }

  const isVideo = kind === 'video'
  const Icon = isVideo ? Play : Image

  return (
    <div className={className}>
      {label && (
        <p className="text-sm font-medium text-gray-700 mb-1.5">{label}</p>
      )}

      {/* Drop zone (shown when no active URL and not uploading) */}
      {!activeUrl && !uploading && (
        <div
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          className={`
            relative flex flex-col items-center justify-center gap-3
            border-2 border-dashed rounded-xl p-8 cursor-pointer transition-all
            ${dragging
              ? 'border-[#E91E8C] bg-pink-50'
              : 'border-gray-300 hover:border-[#E91E8C] hover:bg-pink-50/40'
            }
          `}
        >
          <div className="w-12 h-12 rounded-full bg-gray-100 flex items-center justify-center">
            <Upload size={22} className="text-gray-400" />
          </div>
          <div className="text-center">
            <p className="text-sm font-medium text-gray-700">
              Clique ou arraste o arquivo aqui
            </p>
            <p className="text-xs text-gray-400 mt-1">
              {isVideo
                ? 'MP4, WebM ou MOV — até 500 MB'
                : 'JPG, PNG ou WebP — até 10 MB'}
            </p>
          </div>
        </div>
      )}

      {/* Progress bar during upload */}
      {uploading && (
        <div className="border-2 border-dashed border-[#E91E8C] rounded-xl p-8 bg-pink-50">
          <div className="flex flex-col items-center gap-4">
            <Loader2 size={32} className="text-[#E91E8C] animate-spin" />
            <p className="text-sm font-medium text-[#E91E8C]">Enviando para Supabase...</p>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div
                className="bg-[#E91E8C] h-2 rounded-full transition-all duration-300"
                style={{ width: `${Math.max(progress, 10)}%` }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Preview after upload / existing URL */}
      {activeUrl && !uploading && (
        <div className="relative rounded-xl overflow-hidden border border-gray-200 bg-gray-900">
          {isVideo ? (
            <video
              src={activeUrl}
              className="w-full max-h-48 object-contain"
              controls
              preload="metadata"
            />
          ) : (
            <img
              src={activeUrl}
              alt="preview"
              className="w-full max-h-48 object-cover"
            />
          )}

          {/* Overlay controls */}
          <div className="absolute top-2 right-2 flex gap-1.5">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="p-1.5 bg-white/90 hover:bg-white rounded-lg shadow text-gray-600 hover:text-[#E91E8C] transition-colors"
              title="Trocar arquivo"
            >
              <Upload size={14} />
            </button>
            <button
              type="button"
              onClick={handleClear}
              className="p-1.5 bg-white/90 hover:bg-white rounded-lg shadow text-gray-600 hover:text-red-500 transition-colors"
              title="Remover"
            >
              <X size={14} />
            </button>
          </div>

          {/* Success badge */}
          <div className="absolute bottom-2 left-2 flex items-center gap-1.5 bg-green-600/90 text-white text-xs font-medium px-2.5 py-1 rounded-full">
            <CheckCircle2 size={12} />
            <span>Upload concluído</span>
          </div>

          {/* Type icon */}
          <div className="absolute bottom-2 right-2 w-7 h-7 bg-black/50 rounded-lg flex items-center justify-center">
            <Icon size={14} className="text-white" />
          </div>
        </div>
      )}

      {/* URL text input (fallback / paste) */}
      {!activeUrl && !uploading && (
        <div className="mt-2">
          <p className="text-xs text-gray-400 mb-1">Ou cole uma URL diretamente:</p>
          <input
            type="url"
            placeholder={isVideo ? 'https://..../video.mp4' : 'https://..../image.jpg'}
            className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#E91E8C]/30 focus:border-[#E91E8C]"
            onChange={(e) => { if (e.target.value) onChange(e.target.value) }}
          />
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="mt-2 flex items-center gap-2 text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
          <AlertCircle size={14} className="flex-shrink-0" />
          {error}
        </div>
      )}

      {hint && !error && (
        <p className="mt-1 text-xs text-gray-400">{hint}</p>
      )}

      {/* Hidden input */}
      <input
        ref={inputRef}
        type="file"
        accept={acceptTypes}
        className="sr-only"
        onChange={handleInputChange}
      />
    </div>
  )
}
