import type { AuthUser } from '../types'
import axios, { type AxiosInstance } from 'axios'
import { clearAdminTokens, clearStudentTokens } from '../lib/tokenStorage'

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
      return `${window.location.origin}/api`
    }
  }

  if (fromEnv) {
    return normalizeApiBaseUrl(fromEnv)
  }

  return '/api'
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

type SessionInfo = {user: AuthUser | null; can_refresh: boolean; csrf: string}
let csrfToken = ''
let pending: Promise<SessionInfo> | undefined
let sessionProbe: Promise<AuthUser | null> | undefined
let refreshInFlight: Promise<unknown> | undefined

function readSession() {
  if (!pending) {
    pending = axios.get<SessionInfo>(getApiBaseUrl() + '/auth/csrf/', {
      withCredentials: true, timeout: 15000,
    }).then(({data}) => {
      csrfToken = data.csrf
      return data
    }).finally(() => { pending = undefined })
  }
  return pending
}

export async function ensureCsrfCookie() {
  if (!csrfToken) await readSession()
}

// Read the current cookie after Django rotates it at login. For a different
// API hostname the browser cannot expose the cookie, so use the masked token.
function csrfHeaders() {
  const cookie = document.cookie.match(/(?:^|;\s*)csrftoken=([^;]+)/)?.[1]
  const sameHost = new URL(getApiBaseUrl(), window.location.origin).hostname === location.hostname
  return { 'X-CSRFToken': (sameHost && cookie) || csrfToken }
}

async function refreshSession() {
  if (!refreshInFlight) refreshInFlight = (async () => {
    await ensureCsrfCookie()
    return axios.post(getApiBaseUrl() + '/auth/token/refresh/', {}, {
      withCredentials: true, headers: csrfHeaders(), timeout: 15000,
    })
  })().finally(() => { refreshInFlight = undefined })
  return refreshInFlight
}

export function currentSession() {
  if (!sessionProbe) sessionProbe = readSession().then(async info => {
    if (info.user || !info.can_refresh) return info.user
    await refreshSession()
    return (await readSession()).user
  }).finally(() => { sessionProbe = undefined })
  return sessionProbe
}

function requestUrl(config: { url?: string; baseURL?: string } | undefined): string {
  if (!config?.url) return ''
  try {
    return new URL(config.url, new URL(config.baseURL || getApiBaseUrl(), window.location.origin)).pathname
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
    pathname === '/aluno/redefinir' ||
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

function createApiClient(loginPath: string, clearTokens: () => void): AxiosInstance {
  const client = axios.create({
    baseURL: API_BASE_URL,
    headers: { 'Content-Type': 'application/json' },
    withCredentials: true,
    timeout: 30000,
    xsrfCookieName: 'csrftoken',
    xsrfHeaderName: 'X-CSRFToken',
  })

  client.interceptors.request.use(async (config) => {
    config.baseURL = getApiBaseUrl()
    config.withCredentials = true
    const method = (config.method || 'get').toLowerCase()
    if (method !== 'get' && method !== 'head' && method !== 'options') {
      const target = new URL(config.url || '', window.location.origin)
      const apiOrigin = new URL(config.baseURL, window.location.origin).origin
      if (/^(?:https?:)?\/\//i.test(config.url || '') && target.origin !== apiOrigin) {
        throw new Error('Destino de API inválido.')
      }
      await ensureCsrfCookie()
      config.headers.set('X-CSRFToken', csrfHeaders()['X-CSRFToken'])
    }
    return config
  })

  client.interceptors.response.use(
    (response) => {
      if (/\/(auth\/(login|logout)|users\/(login_with_code|login_with_password|set_password_with_code))\//.test(requestUrl(response.config))) csrfToken = ''
      return response
    },
    async (error) => {
      const original = error.config

      if (error.response?.status === 403 && original && !original._csrfRetry &&
          /csrf/i.test(String(error.response.data?.detail))) {
        original._csrfRetry = true
        await readSession()
        return client(original)
      }
      if (error.response?.status === 401 && original && !original._retry) {
        const path = requestUrl(original)
        // Probe de sessão: 401 = visitante; guards/stores tratam sem reload.
        if (/\/users\/(login_with_password|login_with_code|set_password_with_code)\//.test(path) || path.includes('/auth/logout/') || path.includes('/auth/login/') || path.includes('/auth/token/') || path.includes('/auth/student/')) {
          return attachReadableError(error)
        }

        original._retry = true
        try {
          await refreshSession()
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
