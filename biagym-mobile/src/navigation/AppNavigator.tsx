import React, { useEffect } from 'react';
import { Platform } from 'react-native';
import { NavigationContainer, DarkTheme, DefaultTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useAuthStore } from '@/store/authStore';
import { Screens } from '@/constants';
import { usePreferencesStore } from '@/store/preferencesStore';
import { getThemeColors, getNavTheme } from '@/theme';
import { t } from '@/i18n';
import { Ionicons } from '@expo/vector-icons';

import { OnboardingScreen } from '@/screens/OnboardingScreen';
import { LoginScreen } from '@/screens/LoginScreen';
import { RegisterScreen } from '@/screens/RegisterScreen';
import { HomeScreen } from '@/screens/HomeScreen';
import { WorkoutsScreen } from '@/screens/WorkoutsScreen';
import { WorkoutDetailScreen } from '@/screens/WorkoutDetailScreen';
import { VideoPlayerScreen } from '@/screens/VideoPlayerScreen';
import { WorkoutCompleteScreen } from '@/screens/WorkoutCompleteScreen';
import { ProgramsScreen } from '@/screens/ProgramsScreen';
import { ProgramDetailScreen } from '@/screens/ProgramDetailScreen';
import { ProgressScreen } from '@/screens/ProgressScreen';
import { FavoritesScreen } from '@/screens/FavoritesScreen';
import { HistoryScreen } from '@/screens/HistoryScreen';
import { ProfileScreen } from '@/screens/ProfileScreen';
import { SettingsScreen } from '@/screens/SettingsScreen';
import { NotificationsScreen } from '@/screens/NotificationsScreen';
import { AuthLoadingScreen } from '@/components/AuthLoadingScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const isWeb = Platform.OS === 'web';

const AuthStack = () => (
  <Stack.Navigator screenOptions={{ headerShown: false, animation: isWeb ? 'none' : 'default' }}>
    <Stack.Screen name={Screens.ONBOARDING} component={OnboardingScreen} />
    <Stack.Screen name={Screens.LOGIN} component={LoginScreen} />
    <Stack.Screen name={Screens.REGISTER} component={RegisterScreen} />
  </Stack.Navigator>
);

const MainTabs = () => {
  const theme = usePreferencesStore((s) => s.theme);
  const locale = usePreferencesStore((s) => s.locale);
  const colors = getThemeColors(theme === 'dark');
  const nav = getNavTheme(theme === 'dark');

  return (
    <Tab.Navigator
      key={locale}
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          let iconName: keyof typeof Ionicons.glyphMap = 'home';
          if (route.name === Screens.HOME) iconName = focused ? 'home' : 'home-outline';
          else if (route.name === Screens.WORKOUTS) iconName = focused ? 'fitness' : 'fitness-outline';
          else if (route.name === Screens.PROGRAMS) iconName = focused ? 'list' : 'list-outline';
          else if (route.name === Screens.PROGRESS) iconName = focused ? 'stats-chart' : 'stats-chart-outline';
          else if (route.name === Screens.PROFILE) iconName = focused ? 'person' : 'person-outline';
          return <Ionicons name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: colors.primary[600],
        tabBarInactiveTintColor: colors.gray[400],
        tabBarStyle: {
          backgroundColor: nav.card,
          borderTopColor: nav.border,
          borderTopWidth: 1,
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
        headerShown: false,
        ...(isWeb && { animationEnabled: false }),
      })}
    >
      <Tab.Screen name={Screens.HOME} component={HomeScreen} options={{ title: t('tabs.home') }} />
      <Tab.Screen name={Screens.WORKOUTS} component={WorkoutsScreen} options={{ title: t('tabs.workouts') }} />
      <Tab.Screen name={Screens.PROGRAMS} component={ProgramsScreen} options={{ title: t('tabs.programs') }} />
      <Tab.Screen name={Screens.PROGRESS} component={ProgressScreen} options={{ title: t('tabs.progress') }} />
      <Tab.Screen name={Screens.PROFILE} component={ProfileScreen} options={{ title: t('tabs.profile') }} />
    </Tab.Navigator>
  );
};

const AppStack = () => {
  const theme = usePreferencesStore((s) => s.theme);
  const locale = usePreferencesStore((s) => s.locale);
  const nav = getNavTheme(theme === 'dark');

  return (
    <Stack.Navigator
      key={locale}
      screenOptions={{
        headerStyle: { backgroundColor: nav.card },
        headerTintColor: nav.text,
        headerTitleStyle: { color: nav.text, fontWeight: '600' },
        headerShadowVisible: false,
        contentStyle: { backgroundColor: nav.background },
        animation: isWeb ? 'none' : 'default',
      }}
    >
      <Stack.Screen name="tabs" component={MainTabs} options={{ headerShown: false }} />
      <Stack.Screen name={Screens.WORKOUT_DETAIL} component={WorkoutDetailScreen} options={{ title: t('screens.workoutDetail') }} />
      <Stack.Screen name={Screens.VIDEO_PLAYER} component={VideoPlayerScreen} options={{ headerShown: false, orientation: 'landscape', animation: 'none' }} />
      <Stack.Screen name={Screens.WORKOUT_COMPLETE} component={WorkoutCompleteScreen} options={{ headerShown: false }} />
      <Stack.Screen name={Screens.PROGRAM_DETAIL} component={ProgramDetailScreen} options={{ title: t('screens.programDetail') }} />
      <Stack.Screen name={Screens.FAVORITES} component={FavoritesScreen} options={{ title: t('screens.favorites') }} />
      <Stack.Screen name={Screens.HISTORY} component={HistoryScreen} options={{ title: t('screens.history') }} />
      <Stack.Screen name={Screens.SETTINGS} component={SettingsScreen} options={{ title: t('screens.settings') }} />
      <Stack.Screen name={Screens.NOTIFICATIONS} component={NotificationsScreen} options={{ title: t('screens.notifications') }} />
    </Stack.Navigator>
  );
};

export const AppNavigator = () => {
  const { isAuthenticated, isHydrating, hydrateSession } = useAuthStore();
  const theme = usePreferencesStore((s) => s.theme);
  const nav = getNavTheme(theme === 'dark');

  useEffect(() => {
    hydrateSession();
  }, [hydrateSession]);

  if (isHydrating) {
    return <AuthLoadingScreen />;
  }

  const navTheme =
    theme === 'dark'
      ? {
          ...DarkTheme,
          colors: {
            ...DarkTheme.colors,
            background: nav.background,
            card: nav.card,
            text: nav.text,
            border: nav.border,
            primary: getThemeColors(true).primary[600],
          },
        }
      : {
          ...DefaultTheme,
          colors: {
            ...DefaultTheme.colors,
            background: nav.background,
            card: nav.card,
            text: nav.text,
            border: nav.border,
            primary: getThemeColors(false).primary[600],
          },
        };

  return (
    <NavigationContainer theme={navTheme}>
      {isAuthenticated ? <AppStack /> : <AuthStack />}
    </NavigationContainer>
  );
};
