import api from './api';
import { StorageKeys } from '@/constants';
import { storage } from '@/utils/storage';
import type { LoginRequest, LoginResponse, RegisterRequest, User } from '@/types';

export const authService = {
  async login(data: LoginRequest): Promise<LoginResponse> {
    const response = await api.post<LoginResponse>('/users/login_with_code/', data);
    
    // Store tokens
    await storage.setTokens(response.data.access, response.data.refresh);
    await storage.setUserData(JSON.stringify(response.data.user));
    
    return response.data;
  },

  async register(data: RegisterRequest): Promise<User> {
    const response = await api.post<User>('/users/', data);
    return response.data;
  },

  async logout(): Promise<void> {
    await storage.clear();
  },

  async validateSession(): Promise<User | null> {
    const token = await storage.getAccessToken();
    if (!token) {
      await storage.clear();
      return null;
    }

    try {
      const response = await api.get<User>('/users/me/');
      await storage.setUserData(JSON.stringify(response.data));
      return response.data;
    } catch {
      await storage.clear();
      return null;
    }
  },

  async getCurrentUser(): Promise<User | null> {
    try {
      const userData = await storage.getUserData();
      if (userData) {
        return JSON.parse(userData);
      }
    } catch (error) {
      console.error('Error getting current user:', error);
    }
    return null;
  },

  async updateProfile(data: Partial<User>): Promise<User> {
    const user = await this.getCurrentUser();
    if (!user) throw new Error('User not logged in');

    const response = await api.patch<User>(`/users/${user.id}/`, data);
    await storage.setUserData(JSON.stringify(response.data));
    
    return response.data;
  },

  async markOnboardingSeen(): Promise<void> {
    const user = await this.getCurrentUser();
    if (!user) throw new Error('User not logged in');

    await storage.setItem(StorageKeys.HAS_SEEN_ONBOARDING, 'true');
    await api.patch(`/users/${user.id}/`, { has_seen_onboarding: true });
  },
};