// Capture the local file before upload. No remote fetch or extra video transfer.
export async function videoCover(file: File): Promise<File | null> {
  const video = document.createElement('video')
  const url = URL.createObjectURL(file)
  try {
    return await new Promise((resolve) => {
      const timeout = window.setTimeout(() => resolve(null), 8000)
      const finish = (result: File | null) => {
        clearTimeout(timeout)
        resolve(result)
      }
      video.muted = true
      video.preload = 'auto'
      video.onloadedmetadata = () => {
        video.currentTime = Math.min(1, video.duration / 2) || 0
      }
      video.onerror = () => finish(null)
      video.onseeked = () => {
        const canvas = document.createElement('canvas')
        canvas.width = Math.min(960, video.videoWidth)
        canvas.height = Math.min(1920, Math.round((canvas.width * video.videoHeight) / video.videoWidth))
        canvas.getContext('2d')?.drawImage(video, 0, 0, canvas.width, canvas.height)
        canvas.toBlob(
          (blob) => finish(blob ? new File([blob], 'capa.jpg', { type: 'image/jpeg' }) : null),
          'image/jpeg',
          0.85,
        )
      }
      video.src = url
    })
  } finally {
    video.removeAttribute('src')
    video.load()
    URL.revokeObjectURL(url)
  }
}
