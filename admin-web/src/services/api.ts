import axios from 'axios'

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

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
})

// Attach JWT access token to every request
api.interceptors.request.use((config) => {
  config.baseURL = getApiBaseUrl()
  const token = localStorage.getItem('access_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// Auto-refresh expired tokens + surface readable error messages
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config

    if (error.response?.status === 401 && !original._retry) {
      original._retry = true
      const refresh = localStorage.getItem('refresh_token')

      if (refresh) {
        try {
          const { data } = await axios.post(`${getApiBaseUrl()}/api/auth/token/refresh/`, { refresh })
          localStorage.setItem('access_token', data.access)
          original.headers.Authorization = `Bearer ${data.access}`
          return api(original)
        } catch {
          localStorage.removeItem('access_token')
          localStorage.removeItem('refresh_token')
          window.location.href = '/login'
        }
      } else {
        window.location.href = '/login'
      }
    }

    const data = error.response?.data
    const message: string =
      data?.detail ??
      data?.non_field_errors?.[0] ??
      (typeof data === 'object'
        ? Object.values(data as Record<string, string[]>)
            .flat()
            .join(' ')
        : null) ??
      error.message ??
      'Erro inesperado. Tente novamente.'

    error.readableMessage = message

    return Promise.reject(error)
  }
)

export default api
