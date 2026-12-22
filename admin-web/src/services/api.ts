import axios, { type AxiosInstance } from 'axios'
import { clearAdminTokens, clearStudentTokens } from '../lib/tokenStorage'
import type { AuthUser } from '../types'

function normalizeApiBaseUrl(url: string): string {
  const trimmed = url.replace(/\/$/, '')
  return trimmed.endsWith('/api') ? trimmed : `${trimmed}/api`
}

/** Base da API com sufixo /api — ex.: http://192.168.0.17:8000/api */
export function getApiBaseUrl(): string {
  const fromEnv = (import.meta.env.VITE_API_URL as string | undefined)?.trim()

  if (fromEnv && typeof window !== 'undefined') {
    try {
      const url = new URL(normalizeApiBaseUrl(fromEnv))
      const { hostname, protocol } = window.location
      const envIsLocal = url.hostname === 'localhost' || url.hostname === '127.0.0.1'
      const pageIsLocal = hostname === 'localhost' || hostname === '127.0.0.1'
      if (envIsLocal && !pageIsLocal && protocol.startsWith('http')) {
        url.protocol = protocol
        url.hostname = hostname
      }
      const path = url.pathname.replace(/\/$/, '')
      const base = `${url.protocol}//${url.host}${path}`
      return base.endsWith('/api') ? base : `${base}/api`
    } catch {
      return normalizeApiBaseUrl(fromEnv)
    }
  }

  if (typeof window !== 'undefined') {
    const { hostname, protocol } = window.location
    const isLocal = hostname === 'localhost' || hostname === '127.0.0.1'
    if (!isLocal && protocol.startsWith('http')) {
      // Produção same-site: API sob /api no mesmo host (Nginx)
      return `${protocol}//${hostname}/api`
    }
  }

  if (fromEnv) {
    return normalizeApiBaseUrl(fromEnv)
  }

  return 'http://localhost:8000/api'
}

/** Origem da API sem /api — ex.: http://192.168.0.17:8000 */
export function getApiOrigin(): string {
  return getApiBaseUrl().replace(/\/api\/?$/, '')
}

export const API_BASE_URL = getApiBaseUrl()

function formatResponseBody(data: unknown): string {
  if (data == null) return ''
  if (typeof data === 'string') return data.slice(0, 800)
  if (typeof data === 'object') {
    const record = data as Record<string, unknown>
    if (typeof record.detail === 'string') return record.detail
    if (Array.isArray(record.non_field_errors) && record.non_field_errors[0]) {
      return String(record.non_field_errors[0])
    }
    const flat = Object.values(record as Record<string, string[]>)
      .flat()
      .filter(Boolean)
      .join(' ')
    if (flat) return flat.slice(0, 800)
    try {
      return JSON.stringify(data).slice(0, 800)
    } catch {
      return String(data)
    }
  }
  return String(data)
}

export function getAxiosErrorMessage(err: unknown, fallback = 'Erro inesperado. Tente novamente.'): string {
  if (err && typeof err === 'object' && 'readableMessage' in err) {
    const message = String((err as { readableMessage: string }).readableMessage).trim()
    if (message) return message.replace(/^\[\d+\]\s*/, '')
  }

  if (err && typeof err === 'object' && 'response' in err) {
    const response = (err as { response?: { status?: number; data?: unknown } }).response
    if (response) {
      const body = formatResponseBody(response.data)
      // Auth/validation messages are clearer without the HTTP status prefix
      if (body) return body
      if (response.status != null) return `[${response.status}] ${fallback}`
      return fallback
    }
  }

  if (err instanceof Error && err.message && !/^Request failed with status code \d+$/.test(err.message)) {
    return err.message
  }

  return fallback
}

function attachReadableError(error: unknown): Promise<never> {
  const axiosError = error as {
    response?: { status?: number; data?: unknown }
    message?: string
    readableMessage?: string
  }
  const status = axiosError.response?.status
  const body = formatResponseBody(axiosError.response?.data)
  const message = body
    || (status != null ? `[${status}] ${axiosError.message || 'Erro inesperado. Tente novamente.'}` : '')
    || axiosError.message
    || 'Erro inesperado. Tente novamente.'

  axiosError.readableMessage = message
  return Promise.reject(axiosError)
}

let csrfReady: Promise<void> | null = null
let sessionRequest: Promise<AuthUser | null> | null = null

// Both stores hydrate together. Share only the in-flight request, never a past session.
export function readSession(): Promise<AuthUser | null> {
  if (!sessionRequest) {
    sessionRequest = axios.get<{ user: AuthUser | null }>(`${getApiBaseUrl()}/auth/session/`, {
      withCredentials: true,
    }).then(({ data }) => data.user).finally(() => { sessionRequest = null })
  }
  return sessionRequest
}

/** Garante cookie csrftoken antes de POSTs autenticados por cookie JWT. */
export function ensureCsrfCookie(): Promise<void> {
  if (!csrfReady) {
    csrfReady = axios
      .get(`${getApiBaseUrl()}/auth/csrf/`, { withCredentials: true })
      .then(() => undefined)
      .catch(() => {
        csrfReady = null
      })
  }
  return csrfReady ?? Promise.resolve()
}

function requestUrl(config: { url?: string; baseURL?: string } | undefined): string {
  if (!config?.url) return ''
  try {
    return new URL(config.url, config.baseURL || getApiBaseUrl()).pathname
  } catch {
    return config.url
  }
}

/** Rotas onde um 401 de sessão é esperado (visitante) — sem hard-reload. */
function isPublicAuthPath(pathname: string): boolean {
  if (pathname === '/login') return true
  if (pathname === '/aluno') return true
  return (
    pathname === '/aluno/onboarding' ||
    pathname === '/aluno/cadastro' ||
    pathname === '/aluno/recuperar' ||
    pathname === '/aluno/sem-codigo' ||
    pathname === '/aluno/login'
  )
}

function shouldHardRedirectToLogin(loginPath: string): boolean {
  if (typeof window === 'undefined') return false
  const path = window.location.pathname
  if (isPublicAuthPath(path)) return false
  // Cada cliente só redireciona dentro da sua área (evita /aluno ↔ /login)
  if (loginPath === '/login') return !path.startsWith('/aluno')
  if (loginPath === '/aluno') return path.startsWith('/aluno')
  return false
}

let redirectingToPlans = false

function createApiClient(loginPath: string, clearTokens: () => void): AxiosInstance {
  const client = axios.create({
    baseURL: API_BASE_URL,
    headers: { 'Content-Type': 'application/json' },
    withCredentials: true,
    xsrfCookieName: 'csrftoken',
    withXSRFToken: true,
    xsrfHeaderName: 'X-CSRFToken',
  })

  client.interceptors.request.use(async (config) => {
    config.baseURL = getApiBaseUrl()
    config.withCredentials = true
    const method = (config.method || 'get').toLowerCase()
    if (method !== 'get' && method !== 'head' && method !== 'options') {
      await ensureCsrfCookie()
    }
    return config
  })

  client.interceptors.response.use(
    (response) => response,
    async (error) => {
      const original = error.config
      if (!redirectingToPlans && loginPath === '/aluno' && error.response?.status === 403 && error.response?.data?.code === 'subscription_required' && window.location.pathname.startsWith('/aluno') && window.location.pathname !== '/aluno/planos') {
        redirectingToPlans = true
        window.location.replace('/aluno/planos')
      }

      if (error.response?.status === 401 && original && !original._retry) {
        const path = requestUrl(original)
        // Probe de sessão: 401 = visitante; guards/stores tratam sem reload.
        if (path.includes('/auth/user/') || path.includes('/auth/logout/')) {
          return attachReadableError(error)
        }

        original._retry = true
        try {
          await axios.post(
            `${getApiBaseUrl()}/auth/token/refresh/`,
            {},
            { withCredentials: true, xsrfCookieName: 'csrftoken', xsrfHeaderName: 'X-CSRFToken' },
          )
          return client(original)
        } catch {
          clearTokens()
          if (shouldHardRedirectToLogin(loginPath)) {
            window.location.assign(loginPath)
          }
        }
      }

      return attachReadableError(error)
    }
  )

  return client
}

export const adminApi = createApiClient('/login', clearAdminTokens)

export const studentApi = createApiClient('/aluno', clearStudentTokens)

/** Cliente padrão do painel admin (serviços administrativos). */
export const api = adminApi

export default api
