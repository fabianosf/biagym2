import { describe, expect, it } from 'vitest'
import type { StudentWorkout } from './api'
import { filterWorkouts } from './workoutFilters'

const workouts: StudentWorkout[] = [
  { id: '1', title: 'Força em casa', type: 'casa', level: 'iniciante', duration_minutes: 20, order: 2 },
  { id: '2', title: 'Força na academia', type: 'academia', level: 'iniciante', duration_minutes: 10, order: 1 },
  { id: '3', title: 'Força avançada', type: 'casa', level: 'avancado', duration_minutes: 30, order: 3 },
]

describe('filtros da biblioteca', () => {
  it('combina busca, tipo, nível e duração máxima inclusiva', () => {
    const result = filterWorkouts(workouts, {
      search: 'FORÇA',
      type: 'casa',
      level: 'iniciante',
      maxDuration: 20,
    })
    expect(result.map((workout) => workout.id)).toEqual(['1'])
  })

  it('exclui treinos acima da duração máxima', () => {
    const result = filterWorkouts(workouts, {
      search: '',
      type: '',
      level: '',
      maxDuration: 19,
    })
    expect(result.map((workout) => workout.id)).toEqual(['2'])
  })

  it('sem filtros conserva todos os treinos na ordem original do catálogo', () => {
    const result = filterWorkouts(workouts, {
      search: '',
      type: '',
      level: '',
      maxDuration: null,
    })
    expect(result.map((workout) => workout.id)).toEqual(['2', '1', '3'])
    expect(workouts.map((workout) => workout.id)).toEqual(['1', '2', '3'])
  })
})
