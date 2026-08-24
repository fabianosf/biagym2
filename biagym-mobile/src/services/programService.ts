import api from './api';
import type { Program, Workout } from '@/types';

export const programService = {
  async getPrograms(): Promise<Program[]> {
    const response = await api.get<{ programs: Program[]; total: number }>('/programs/student_programs/');
    return response.data.programs;
  },

  async getProgramById(id: string): Promise<Program> {
    const response = await api.get<Program>(`/programs/${id}/`);
    return response.data;
  },

  async getProgramWorkouts(id: string): Promise<Workout[]> {
    const response = await api.get<{ workouts: Workout[] }>(`/programs/${id}/workouts/`);
    return response.data.workouts;
  },
};