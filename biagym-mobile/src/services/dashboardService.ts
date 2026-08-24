import api from './api';
import type { StudentDashboard } from '@/types';

export const dashboardService = {
  async getDashboard(): Promise<StudentDashboard> {
    const response = await api.get<StudentDashboard>('/users/dashboard/student/');
    return response.data;
  },
};