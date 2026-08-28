import { usePreferencesStore } from '../store/preferencesStore'
import { translations, type Locale } from './translations'

function getNested(obj: Record<string, unknown>, path: string): string | undefined {
  const keys = path.split('.')
  let current: unknown = obj
  for (const key of keys) {
    if (current == null || typeof current !== 'object') return undefined
    current = (current as Record<string, unknown>)[key]
  }
  return typeof current === 'string' ? current : undefined
}

export function useTranslation() {
  const locale = usePreferencesStore((s) => s.locale) as Locale

  const t = (key: string): string => {
    return getNested(translations[locale] as Record<string, unknown>, key) ?? key
  }

  return { t, locale }
}
