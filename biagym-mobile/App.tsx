import React, { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { AppNavigator } from './src/navigation/AppNavigator';
import { usePreferencesStore } from './src/store/preferencesStore';

export default function App() {
  const hydrate = usePreferencesStore((s) => s.hydrate);
  const theme = usePreferencesStore((s) => s.theme);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  useEffect(() => {
    if (!__DEV__ || typeof document === 'undefined') return;
    const { LogBox } = require('react-native');
    LogBox.ignoreLogs([
      'Download the React DevTools',
      'style.resizeMode is deprecated',
      'style.tintColor is deprecated',
      'useNativeDriver',
      'shadow',
    ]);
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <AppNavigator />
        <StatusBar style={theme === 'dark' ? 'light' : 'dark'} />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
