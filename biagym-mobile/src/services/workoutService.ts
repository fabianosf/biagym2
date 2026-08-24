import api from './api';
import type { Workout, WorkoutFilters } from '@/types';

export const workoutService = {
  async getWorkouts(filters?: WorkoutFilters): Promise<Workout[]> {
    const params: any = {};
    
    if (filters?.level) params.level = filters.level;
    if (filters?.type) params.type = filters.type;
    if (filters?.search) params.search = filters.search;

    const response = await api.get<{ workouts: Workout[]; total: number }>('/workouts/library/', { params });
    return response.data.workouts;
  },

  async getWorkoutById(id: string): Promise<Workout> {
    const response = await api.get<Workout>(`/workouts/${id}/`);
    return response.data;
  },

  async completeWorkout(id: string, durationSeconds: number, calories?: number): Promise<any> {
    const response = await api.post(`/workouts/${id}/complete/`, {
      duration_seconds: durationSeconds,
      calories: calories,
    });
    return response.data;
  },

  async toggleFavorite(id: string): Promise<{ is_favorite: boolean; message: string }> {
    const response = await api.post(`/workouts/${id}/favorite/`);
    return response.data;
  },

  async getFavorites(): Promise<Workout[]> {
    const response = await api.get<Workout[]>('/workouts/favorites/');
    return response.data;
  },

  async getProgramWorkouts(programId: string): Promise<Workout[]> {
    const response = await api.get<{ workouts: Workout[] }>(`/programs/${programId}/workouts/`);
    return response.data.workouts;
  },
};