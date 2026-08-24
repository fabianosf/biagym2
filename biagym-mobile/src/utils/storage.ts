import * as SecureStore from 'expo-secure-store';
import { StorageKeys } from '@/constants';

export const storage = {
  async setItem(key: string, value: string): Promise<void> {
    try {
      await SecureStore.setItemAsync(key, value);
    } catch (error) {
      console.error('Error saving to storage:', error);
      throw error;
    }
  },

  async getItem(key: string): Promise<string | null> {
    try {
      return await SecureStore.getItemAsync(key);
    } catch (error) {
      console.error('Error reading from storage:', error);
      return null;
    }
  },

  async removeItem(key: string): Promise<void> {
    try {
      await SecureStore.deleteItemAsync(key);
    } catch (error) {
      console.error('Error deleting from storage:', error);
      throw error;
    }
  },

  async clear(): Promise<void> {
    try {
      await SecureStore.deleteItemAsync(StorageKeys.ACCESS_TOKEN);
      await SecureStore.deleteItemAsync(StorageKeys.REFRESH_TOKEN);
      await SecureStore.deleteItemAsync(StorageKeys.USER_DATA);
    } catch (error) {
      console.error('Error clearing storage:', error);
      throw error;
    }
  },

  // Auth helpers
  async setTokens(accessToken: string, refreshToken: string): Promise<void> {
    await Promise.all([
      this.setItem(StorageKeys.ACCESS_TOKEN, accessToken),
      this.setItem(StorageKeys.REFRESH_TOKEN, refreshToken),
    ]);
  },

  async getAccessToken(): Promise<string | null> {
    return this.getItem(StorageKeys.ACCESS_TOKEN);
  },

  async getRefreshToken(): Promise<string | null> {
    return this.getItem(StorageKeys.REFRESH_TOKEN);
  },

  async setUserData(userData: string): Promise<void> {
    return this.setItem(StorageKeys.USER_DATA, userData);
  },

  async getUserData(): Promise<string | null> {
    return this.getItem(StorageKeys.USER_DATA);
  },
};