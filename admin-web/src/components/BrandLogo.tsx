import { usePreferencesStore } from '../store/preferencesStore'

export function BrandLogo({ className = 'h-14 w-auto', theme: override }: { className?: string; theme?: 'light' | 'dark' }) {
  const theme = usePreferencesStore((s) => s.theme)
  const src = (override || theme) === 'dark' ? '/logo-escuro.jpg' : '/logo-branco.jpg'
  return (
    <img
      src={src}
      alt="Mãe Atleta"
      className={`object-contain bg-[var(--app-page)] ${className}`}
    />
  )
}
