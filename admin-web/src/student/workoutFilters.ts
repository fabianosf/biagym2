import type { StudentWorkout } from './api'

interface WorkoutFilters {
  search: string
  type: string
  level: string
  maxDuration: number | null
}

export function filterWorkouts(workouts: StudentWorkout[], filters: WorkoutFilters): StudentWorkout[] {
  const search = filters.search.toLowerCase()
  return [...workouts]
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
    .filter((workout) =>
      (!filters.type || workout.type === filters.type) &&
      (!filters.level || workout.level === filters.level) &&
      (filters.maxDuration === null || workout.duration_minutes <= filters.maxDuration) &&
      workout.title.toLowerCase().includes(search)
    )
}
