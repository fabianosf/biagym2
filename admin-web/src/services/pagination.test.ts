import { expect, it, vi } from 'vitest'
import { allPages } from './pagination'

it('includes the last partial page of a picker', async () => {
  const fetch = vi.fn(async ({ page }: { page: number }) => ({
    count: 3, next: page === 1 ? '/?page=2' : null, previous: null,
    results: page === 1 ? ['A', 'B'] : ['C'],
  }))
  expect(await allPages(fetch)).toEqual(['A', 'B', 'C'])
  expect(fetch).toHaveBeenLastCalledWith({ page: 2, page_size: 100 })
})

it('does not report a truncated picker as complete on network error', async () => {
  await expect(allPages(async ({ page }) => {
    if (page === 2) throw new Error('Offline')
    return { count: 2, next: '/?page=2', previous: null, results: ['A'] }
  })).rejects.toThrow('Offline')
})
