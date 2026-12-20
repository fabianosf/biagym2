import { describe, expect, it, beforeEach } from 'vitest'
import { clearLegacyTokenStorage, hasStoredSessionTokens } from './tokenStorage'

describe('tokenStorage cookie migration', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('clears legacy JWT keys from localStorage', () => {
    localStorage.setItem('biagym_admin_access_token', 'secret')
    localStorage.setItem('access_token', 'legacy')
    clearLegacyTokenStorage()
    expect(hasStoredSessionTokens()).toBe(false)
  })

  it('removes persisted personal profiles from previous versions', () => {
    localStorage.setItem('biagym-student-auth', '{"state":{}}')
    localStorage.setItem('biagym-admin-auth', '{"state":{}}')
    clearLegacyTokenStorage()
    expect(localStorage.getItem('biagym-student-auth')).toBeNull()
    expect(localStorage.getItem('biagym-admin-auth')).toBeNull()
  })

  it('reports no stored session tokens by default', () => {
    expect(hasStoredSessionTokens()).toBe(false)
  })
})
