import type { PaginatedResponse } from '../types'

/** Pickers filter locally. Fetch every page without following absolute URLs from the proxy. */
export async function allPages<T>(
  fetchPage: (params: { page: number; page_size: number }) => Promise<PaginatedResponse<T>>,
): Promise<T[]> {
  const rows: T[] = []
  for (let page = 1; ; page++) {
    const result = await fetchPage({ page, page_size: 100 })
    rows.push(...result.results)
    if (!result.next || !result.results.length || rows.length >= result.count) return rows
  }
}
