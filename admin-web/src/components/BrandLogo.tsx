import { usePreferencesStore } from '../store/preferencesStore'

export function BrandLogo({ className = 'h-14 w-auto' }: { className?: string }) {
  const theme = usePreferencesStore((s) => s.theme)
  const src = theme === 'dark' ? '/logo-preto.jpeg' : '/logo-branco.jpeg'
  return <img src={src} alt="Mãe Atleta" className={className} />
}
