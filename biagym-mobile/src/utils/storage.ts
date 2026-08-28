import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { StorageKeys } from '@/constants';

const isWeb = Platform.OS === 'web';

async function write(key: string, value: string): Promise<void> {
  if (isWeb) {
    localStorage.setItem(key, value);
    return;
  }
  await SecureStore.setItemAsync(key, value);
}

async function read(key: string): Promise<string | null> {
  if (isWeb) {
    return localStorage.getItem(key);
  }
  return SecureStore.getItemAsync(key);
}

async function remove(key: string): Promise<void> {
  if (isWeb) {
    localStorage.removeItem(key);
    return;
  }
  await SecureStore.deleteItemAsync(key);
}

export const storage = {
  async setItem(key: string, value: string): Promise<void> {
    try {
      await write(key, value);
    } catch (error) {
      console.error('Error saving to storage:', error);
      throw error;
    }
  },

  async getItem(key: string): Promise<string | null> {
    try {
      return await read(key);
    } catch (error) {
      console.error('Error reading from storage:', error);
      return null;
    }
  },

  async removeItem(key: string): Promise<void> {
    try {
      await remove(key);
    } catch (error) {
      console.error('Error deleting from storage:', error);
      throw error;
    }
  },

  async clear(): Promise<void> {
    try {
      await Promise.all([
        remove(StorageKeys.ACCESS_TOKEN),
        remove(StorageKeys.REFRESH_TOKEN),
        remove(StorageKeys.USER_DATA),
      ]);
    } catch (error) {
      console.error('Error clearing storage:', error);
      throw error;
    }
  },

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
