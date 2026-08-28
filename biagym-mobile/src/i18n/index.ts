import { I18n } from 'i18n-js'
import { pt } from './locales/pt'
import { en } from './locales/en'

export type AppLocale = 'pt' | 'en'

const i18n = new I18n({ pt, en })
i18n.defaultLocale = 'pt'
i18n.enableFallback = true
i18n.locale = 'pt'

export function setI18nLocale(locale: AppLocale) {
  i18n.locale = locale
}

export function t(key: string, options?: Record<string, unknown>): string {
  return i18n.t(key, options)
}

export function getLocale(): AppLocale {
  return i18n.locale === 'en' ? 'en' : 'pt'
}
