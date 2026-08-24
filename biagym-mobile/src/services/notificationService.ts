import api from './api';
import type { Notification, PaginatedResponse } from '@/types';

export const notificationService = {
  async getNotifications(): Promise<Notification[]> {
    const response = await api.get<Notification[] | PaginatedResponse<Notification>>('/notifications/');
    const data = response.data;
    // Handle both paginated { count, results } and plain array responses
    if (Array.isArray(data)) return data;
    return (data as PaginatedResponse<Notification>).results ?? [];
  },

  async markAsRead(id: string): Promise<void> {
    await api.post(`/notifications/${id}/mark_read/`);
  },

  async markAllAsRead(): Promise<void> {
    await api.post('/notifications/mark_all_read/');
  },

  async getUnreadCount(): Promise<number> {
    const response = await api.get<{ unread_count: number }>('/notifications/unread_count/');
    return response.data.unread_count;
  },
};
