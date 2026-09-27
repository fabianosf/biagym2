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

  it('reports no stored session tokens by default', () => {
    expect(hasStoredSessionTokens()).toBe(false)
  })
})
