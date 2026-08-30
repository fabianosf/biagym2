export const ADMIN_ACCESS_KEY = 'biagym_admin_access_token'
export const ADMIN_REFRESH_KEY = 'biagym_admin_refresh_token'
export const STUDENT_ACCESS_KEY = 'biagym_student_access_token'
export const STUDENT_REFRESH_KEY = 'biagym_student_refresh_token'

const LEGACY_ACCESS = 'access_token'
const LEGACY_REFRESH = 'refresh_token'
const LEGACY_PERSIST = 'biagym-admin-auth'

/** Migra tokens legados (sessão única) para chaves separadas admin/aluno. */
export function migrateLegacyTokens(): void {
  const legacyAccess = localStorage.getItem(LEGACY_ACCESS)
  if (!legacyAccess) return

  let role: string | undefined
  try {
    const raw = localStorage.getItem(LEGACY_PERSIST)
    if (raw) {
      role = JSON.parse(raw)?.state?.user?.role
    }
  } catch {
    // ignore
  }

  if (role === 'student') {
    if (!localStorage.getItem(STUDENT_ACCESS_KEY)) {
      localStorage.setItem(STUDENT_ACCESS_KEY, legacyAccess)
      const refresh = localStorage.getItem(LEGACY_REFRESH)
      if (refresh) localStorage.setItem(STUDENT_REFRESH_KEY, refresh)
    }
  } else if (!localStorage.getItem(ADMIN_ACCESS_KEY)) {
    localStorage.setItem(ADMIN_ACCESS_KEY, legacyAccess)
    const refresh = localStorage.getItem(LEGACY_REFRESH)
    if (refresh) localStorage.setItem(ADMIN_REFRESH_KEY, refresh)
  }

  localStorage.removeItem(LEGACY_ACCESS)
  localStorage.removeItem(LEGACY_REFRESH)
}

export function clearAdminTokens(): void {
  localStorage.removeItem(ADMIN_ACCESS_KEY)
  localStorage.removeItem(ADMIN_REFRESH_KEY)
}

export function clearStudentTokens(): void {
  localStorage.removeItem(STUDENT_ACCESS_KEY)
  localStorage.removeItem(STUDENT_REFRESH_KEY)
}
