/** Limpa tokens legados do localStorage (sessão agora é cookie httpOnly). */

export const ADMIN_ACCESS_KEY = 'biagym_admin_access_token'
export const ADMIN_REFRESH_KEY = 'biagym_admin_refresh_token'
export const STUDENT_ACCESS_KEY = 'biagym_student_access_token'
export const STUDENT_REFRESH_KEY = 'biagym_student_refresh_token'

const LEGACY_KEYS = [
  ADMIN_ACCESS_KEY,
  ADMIN_REFRESH_KEY,
  STUDENT_ACCESS_KEY,
  STUDENT_REFRESH_KEY,
  'access_token',
  'refresh_token',
  'biagym-admin-auth',
  'biagym-student-auth',
]

/** Remove JWT antigos do localStorage (migração para cookie httpOnly). */
export function clearLegacyTokenStorage(): void {
  for (const key of LEGACY_KEYS) {
    localStorage.removeItem(key)
  }
}

/** @deprecated Use clearLegacyTokenStorage — tokens não ficam mais no storage. */
export function migrateLegacyTokens(): void {
  clearLegacyTokenStorage()
}

export function clearAdminTokens(): void {
  localStorage.removeItem(ADMIN_ACCESS_KEY)
  localStorage.removeItem(ADMIN_REFRESH_KEY)
}

export function clearStudentTokens(): void {
  localStorage.removeItem(STUDENT_ACCESS_KEY)
  localStorage.removeItem(STUDENT_REFRESH_KEY)
}

/** True se ainda existir JWT de sessão no localStorage (não deveria após hardening). */
export function hasStoredSessionTokens(): boolean {
  return LEGACY_KEYS.some((key) => Boolean(localStorage.getItem(key)))
}
