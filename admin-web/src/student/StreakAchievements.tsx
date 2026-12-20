import { Trophy } from 'lucide-react'

interface StreakAchievementsProps {
  longestStreak: number
  labels: {
    title: string
    description: string
    days: string
    unlocked: string
    locked: string
  }
}

export function StreakAchievements({ longestStreak, labels }: StreakAchievementsProps) {
  return (
    <section className="bg-[var(--aluno-card)] border border-[var(--aluno-line)] rounded-2xl p-4 mt-4">
      <h2 className="font-extrabold">{labels.title}</h2>
      <p className="text-sm text-[var(--aluno-muted)] mt-1">{labels.description}</p>
      <ul className="grid grid-cols-2 sm:grid-cols-3 gap-2 mt-3">
        {[7, 14, 30, 60, 90].map((days) => {
          const unlocked = longestStreak >= days
          return (
            <li key={days} className="rounded-xl border border-[var(--aluno-line)] p-3 text-sm">
              <Trophy aria-hidden="true" size={20} className={unlocked ? 'text-[var(--aluno-accent)]' : 'text-[var(--aluno-muted)]'} />
              <p className="font-bold mt-1">{days} {labels.days}</p>
              <p className={unlocked ? 'text-[var(--aluno-accent)]' : 'text-[var(--aluno-muted)]'}>
                {unlocked ? labels.unlocked : labels.locked}
              </p>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
