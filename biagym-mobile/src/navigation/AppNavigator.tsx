import React, { useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useAuthStore } from '@/store/authStore';
import { Colors, Screens } from '@/constants';
import { Ionicons } from '@expo/vector-icons';

// Auth Screens
import { OnboardingScreen } from '@/screens/OnboardingScreen';
import { LoginScreen } from '@/screens/LoginScreen';
import { RegisterScreen } from '@/screens/RegisterScreen';

// App Screens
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

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

// ─── Auth Stack ───────────────────────────────────────────────────────────────
const AuthStack = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name={Screens.ONBOARDING} component={OnboardingScreen} />
    <Stack.Screen name={Screens.LOGIN} component={LoginScreen} />
    <Stack.Screen name={Screens.REGISTER} component={RegisterScreen} />
  </Stack.Navigator>
);

// ─── Bottom Tabs ──────────────────────────────────────────────────────────────
const MainTabs = () => (
  <Tab.Navigator
    screenOptions={({ route }) => ({
      tabBarIcon: ({ focused, color, size }) => {
        let iconName: keyof typeof Ionicons.glyphMap = 'home';

        if (route.name === Screens.HOME) {
          iconName = focused ? 'home' : 'home-outline';
        } else if (route.name === Screens.WORKOUTS) {
          iconName = focused ? 'fitness' : 'fitness-outline';
        } else if (route.name === Screens.PROGRAMS) {
          iconName = focused ? 'list' : 'list-outline';
        } else if (route.name === Screens.PROGRESS) {
          iconName = focused ? 'stats-chart' : 'stats-chart-outline';
        } else if (route.name === Screens.PROFILE) {
          iconName = focused ? 'person' : 'person-outline';
        }

        return <Ionicons name={iconName} size={size} color={color} />;
      },
      tabBarActiveTintColor: Colors.primary[600],
      tabBarInactiveTintColor: Colors.gray[400],
      headerShown: false,
    })}
  >
    <Tab.Screen name={Screens.HOME} component={HomeScreen} options={{ title: 'Home' }} />
    <Tab.Screen name={Screens.WORKOUTS} component={WorkoutsScreen} options={{ title: 'Treinos' }} />
    <Tab.Screen name={Screens.PROGRAMS} component={ProgramsScreen} options={{ title: 'Programas' }} />
    <Tab.Screen name={Screens.PROGRESS} component={ProgressScreen} options={{ title: 'Progresso' }} />
    <Tab.Screen name={Screens.PROFILE} component={ProfileScreen} options={{ title: 'Perfil' }} />
  </Tab.Navigator>
);

// ─── App Stack ────────────────────────────────────────────────────────────────
const AppStack = () => (
  <Stack.Navigator>
    <Stack.Screen name="tabs" component={MainTabs} options={{ headerShown: false }} />
    <Stack.Screen
      name={Screens.WORKOUT_DETAIL}
      component={WorkoutDetailScreen}
      options={{ title: 'Detalhes do Treino' }}
    />
    <Stack.Screen
      name={Screens.VIDEO_PLAYER}
      component={VideoPlayerScreen}
      options={{ headerShown: false, orientation: 'landscape', animation: 'none' }}
    />
    <Stack.Screen
      name={Screens.WORKOUT_COMPLETE}
      component={WorkoutCompleteScreen}
      options={{ headerShown: false }}
    />
    <Stack.Screen
      name={Screens.PROGRAM_DETAIL}
      component={ProgramDetailScreen}
      options={{ title: 'Detalhes do Programa' }}
    />
    <Stack.Screen
      name={Screens.FAVORITES}
      component={FavoritesScreen}
      options={{ title: 'Favoritos' }}
    />
    <Stack.Screen
      name={Screens.HISTORY}
      component={HistoryScreen}
      options={{ title: 'Histórico' }}
    />
    <Stack.Screen
      name={Screens.SETTINGS}
      component={SettingsScreen}
      options={{ title: 'Configurações' }}
    />
    <Stack.Screen
      name={Screens.NOTIFICATIONS}
      component={NotificationsScreen}
      options={{ title: 'Notificações' }}
    />
  </Stack.Navigator>
);

// ─── Root Navigator ───────────────────────────────────────────────────────────
export const AppNavigator = () => {
  const { isAuthenticated, refreshUser } = useAuthStore();

  useEffect(() => {
    refreshUser();
  }, []);

  return (
    <NavigationContainer>
      {isAuthenticated ? <AppStack /> : <AuthStack />}
    </NavigationContainer>
  );
};
