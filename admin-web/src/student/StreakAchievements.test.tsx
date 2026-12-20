import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { StreakAchievements } from './StreakAchievements'

const labels = {
  title: 'Conquistas',
  description: 'Maior sequência',
  days: 'dias',
  unlocked: 'Conquistada',
  locked: 'Pendente',
}

function statuses(longestStreak: number) {
  const container = document.createElement('div')
  container.innerHTML = renderToStaticMarkup(<StreakAchievements longestStreak={longestStreak} labels={labels} />)
  return Array.from(container.querySelectorAll('li'), (item) => item.textContent)
}

describe('conquistas por sequência', () => {
  it('mantém os marcos bloqueados antes de serem atingidos', () => {
    expect(statuses(6)[0]).toContain('Pendente')
    expect(statuses(0).every((item) => item?.includes('Pendente'))).toBe(true)
  })

  it('libera os marcos atingidos e mantém os seguintes pendentes', () => {
    const items = statuses(14)
    expect(items[0]).toContain('Conquistada')
    expect(items[1]).toContain('Conquistada')
    expect(items[2]).toContain('Pendente')
  })

  it('libera todas as conquistas a partir do último marco', () => {
    expect(statuses(90).every((item) => item?.includes('Conquistada'))).toBe(true)
  })
})
