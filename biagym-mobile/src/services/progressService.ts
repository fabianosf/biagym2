import api from './api';
import type { UserStats, WorkoutHistory } from '@/types';

export const progressService = {
  async getStats(): Promise<UserStats> {
    const response = await api.get<UserStats>('/progress/workout-progress/stats/');
    return response.data;
  },

  async getHistory(days: number = 30): Promise<WorkoutHistory> {
    const response = await api.get<{ history: WorkoutHistory; total_days: number }>(
      '/progress/workout-progress/history/',
      { params: { days } }
    );
    return response.data.history;
  },

  async getHistoryList(days: number = 30): Promise<any[]> {
    const history = await this.getHistory(days);
    const list: any[] = [];
    
    for (const [date, workouts] of Object.entries(history)) {
      list.push({ date, workouts });
    }
    
    return list;
  },
};