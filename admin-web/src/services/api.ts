import axios, { type AxiosInstance } from 'axios'
import {
  ADMIN_ACCESS_KEY,
  ADMIN_REFRESH_KEY,
  STUDENT_ACCESS_KEY,
  STUDENT_REFRESH_KEY,
  clearAdminTokens,
  clearStudentTokens,
} from '../lib/tokenStorage'

/** Usa o mesmo host do navegador em LAN (ex.: celular em 192.168.x.x:3000 → API em :8000). */
export function getApiBaseUrl(): string {
  const fromEnv = (import.meta.env.VITE_API_URL as string | undefined)?.trim()

  if (typeof window !== 'undefined') {
    const { hostname, protocol } = window.location
    const isLocal = hostname === 'localhost' || hostname === '127.0.0.1'
    if (!isLocal && protocol.startsWith('http')) {
      return `${protocol}//${hostname}:8000`
    }
  }

  return fromEnv || 'http://localhost:8000'
}

export const API_BASE_URL = getApiBaseUrl()

export function getAxiosErrorMessage(err: unknown, fallback = 'Erro inesperado. Tente novamente.'): string {
  if (err && typeof err === 'object' && 'readableMessage' in err) {
    const message = String((err as { readableMessage: string }).readableMessage).trim()
    if (message) return message
  }
  if (err instanceof Error && err.message && !/^Request failed with status code \d+$/.test(err.message)) {
    return err.message
  }
  return fallback
}

function attachReadableError(error: unknown): Promise<never> {
  const axiosError = error as {
    response?: { data?: Record<string, unknown> }
    message?: string
    readableMessage?: string
  }
  const data = axiosError.response?.data
  const message: string =
    (data?.detail as string) ??
    (Array.isArray(data?.non_field_errors) ? String(data.non_field_errors[0]) : null) ??
    (typeof data === 'object' && data
      ? Object.values(data as Record<string, string[]>)
          .flat()
          .join(' ')
      : null) ??
    axiosError.message ??
    'Erro inesperado. Tente novamente.'

  axiosError.readableMessage = message
  return Promise.reject(axiosError)
}

function createApiClient(
  accessKey: string,
  refreshKey: string,
  loginPath: string,
  clearTokens: () => void
): AxiosInstance {
  const client = axios.create({
    baseURL: API_BASE_URL,
    headers: { 'Content-Type': 'application/json' },
  })

  client.interceptors.request.use((config) => {
    config.baseURL = getApiBaseUrl()
    const token = localStorage.getItem(accessKey)
    if (token) config.headers.Authorization = `Bearer ${token}`
    return config
  })

  client.interceptors.response.use(
    (response) => response,
    async (error) => {
      const original = error.config

      if (error.response?.status === 401 && original && !original._retry) {
        original._retry = true
        const refresh = localStorage.getItem(refreshKey)

        if (refresh) {
          try {
            const { data } = await axios.post(`${getApiBaseUrl()}/api/auth/token/refresh/`, { refresh })
            localStorage.setItem(accessKey, data.access)
            original.headers.Authorization = `Bearer ${data.access}`
            return client(original)
          } catch {
            clearTokens()
            window.location.href = loginPath
          }
        } else {
          clearTokens()
          window.location.href = loginPath
        }
      }

      return attachReadableError(error)
    }
  )

  return client
}

export const adminApi = createApiClient(ADMIN_ACCESS_KEY, ADMIN_REFRESH_KEY, '/login', clearAdminTokens)

export const studentApi = createApiClient(
  STUDENT_ACCESS_KEY,
  STUDENT_REFRESH_KEY,
  '/aluno/login',
  clearStudentTokens
)

/** Cliente padrão do painel admin (serviços administrativos). */
export const api = adminApi

export default api
