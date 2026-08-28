import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuthStore } from '@/store/authStore';
import { useFocusEffect } from '@react-navigation/native';
import { dashboardService } from '@/services/dashboardService';
import { WorkoutCard } from '@/components/WorkoutCard';
import { StudentStatusBanner } from '@/components/StudentStatusBanner';
import { WorkoutMediaPreview } from '@/components/WorkoutMediaPreview';
import { AppImage } from '@/components/AppImage';
import { resolveMediaUrl } from '@/utils/mediaUrl';
import { Screens, Images } from '@/constants';
import { useThemeColors, useThemedStyles } from '@/hooks/useThemedStyles';
import { useResponsive } from '@/hooks/useResponsive';
import type { ThemeColors } from '@/theme';
import { t } from '@/i18n';
import type { StudentDashboard } from '@/types';

export const HomeScreen = ({ navigation }: any) => {
  const insets = useSafeAreaInsets();
  const user = useAuthStore((state) => state.user);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const colors = useThemeColors();
  const styles = useThemedStyles(createStyles);
  const layout = useResponsive();
  const [dashboard, setDashboard] = useState<StudentDashboard | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState(false);

  const loadDashboard = useCallback(async () => {
    if (!isAuthenticated) {
      setIsLoading(false);
      setRefreshing(false);
      return;
    }

    try {
      setLoadError(false);
      const data = await dashboardService.getDashboard();
      setDashboard(data);
    } catch (error) {
      console.error('Error loading dashboard:', error);
      setLoadError(true);
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  }, [isAuthenticated]);

  useFocusEffect(
    useCallback(() => {
      loadDashboard();
    }, [loadDashboard]),
  );

  const onRefresh = () => {
    setRefreshing(true);
    loadDashboard();
  };

  if (isLoading) {
    return (
      <View style={[styles.container, styles.centered, { paddingTop: insets.top }]}>
        <ActivityIndicator size="large" color={colors.primary[600]} />
        <Text style={styles.loadingText}>Carregando...</Text>
      </View>
    );
  }

  if (loadError || !dashboard) {
    return (
      <View style={[styles.container, { paddingTop: insets.top, paddingHorizontal: layout.contentPadding }]}>
        <View style={styles.emptyCard}>
          <Ionicons name="cloud-offline-outline" size={48} color={colors.gray[400]} />
          <Text style={styles.emptyTitle}>Não foi possível carregar</Text>
          <Text style={styles.emptyText}>
            Verifique sua conexão e faça login novamente se o problema persistir.
          </Text>
          <TouchableOpacity style={styles.retryButton} onPress={() => { setIsLoading(true); loadDashboard(); }}>
            <Text style={styles.retryButtonText}>Tentar novamente</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  const heroWorkout = dashboard.next_workout;
  const otherWorkouts = heroWorkout
    ? dashboard.workouts.filter((w) => w.id !== heroWorkout.id)
    : dashboard.workouts;

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary[600]} />
        }
      >
        <View style={[styles.header, { paddingHorizontal: layout.contentPadding }]}>
          <View style={styles.headerTop}>
            <View style={styles.headerTextWrap}>
              <Text style={[styles.greeting, { fontSize: layout.greetingSize }]} numberOfLines={1}>
                Olá, {user?.first_name || 'Atleta'}! 👋
              </Text>
              <Text style={styles.subGreeting}>Vamos treinar hoje?</Text>
            </View>
            <TouchableOpacity
              style={styles.notificationButton}
              onPress={() => navigation.navigate(Screens.NOTIFICATIONS)}
            >
              <Ionicons name="notifications-outline" size={24} color={colors.gray[700]} />
              {dashboard.unread_notifications > 0 && (
                <View style={styles.notificationBadge}>
                  <Text style={styles.notificationBadgeText}>{dashboard.unread_notifications}</Text>
                </View>
              )}
            </TouchableOpacity>
          </View>

          {user?.status && <StudentStatusBanner status={user.status} />}

          <View style={styles.quickActions}>
            <Text style={styles.quickActionsLabel}>{t('home.quickActions')}</Text>
            <View style={styles.quickActionsRow}>
              <TouchableOpacity
                style={styles.quickActionBtn}
                onPress={() => navigation.navigate(Screens.FAVORITES)}
              >
                <Ionicons name="heart-outline" size={20} color={colors.primary[600]} />
                <Text style={styles.quickActionText}>{t('home.favorites')}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.quickActionBtn}
                onPress={() => navigation.navigate(Screens.HISTORY)}
              >
                <Ionicons name="calendar-outline" size={20} color={colors.primary[600]} />
                <Text style={styles.quickActionText}>{t('home.history')}</Text>
              </TouchableOpacity>
            </View>
          </View>

          {dashboard.stats.current_streak > 0 && (
            <View style={styles.streakCard}>
              <Ionicons name="flame" size={24} color={colors.primary[500]} />
              <View style={styles.streakInfo}>
                <Text style={styles.streakValue}>{dashboard.stats.current_streak} dias</Text>
                <Text style={styles.streakLabel}>Sequência atual</Text>
              </View>
            </View>
          )}
        </View>

        {heroWorkout && (
          <View style={[styles.section, { paddingHorizontal: layout.contentPadding }]}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>
                {otherWorkouts.length === 0 ? 'Treino de Hoje' : 'Próximo Treino'}
              </Text>
            </View>
            <TouchableOpacity
              style={[styles.nextWorkoutCard, { height: layout.heroHeight }]}
              onPress={() => navigation.navigate(Screens.WORKOUT_DETAIL, { id: heroWorkout.id })}
            >
              <WorkoutMediaPreview
                workout={heroWorkout}
                style={styles.nextWorkoutImage}
                resizeMode="cover"
              />
              <LinearGradient colors={['transparent', 'rgba(0,0,0,0.8)']} style={styles.nextWorkoutGradient}>
                <View style={styles.nextWorkoutContent}>
                  <Text style={styles.nextWorkoutTitle} numberOfLines={2}>{heroWorkout.title}</Text>
                  <View style={styles.nextWorkoutMeta}>
                    <Ionicons name="time-outline" size={16} color="#fff" />
                    <Text style={styles.nextWorkoutMetaText}>{heroWorkout.duration_minutes} min</Text>
                  </View>
                </View>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        )}

        {!heroWorkout && dashboard.workouts.length === 0 && (
          <View style={[styles.emptyCard, { marginHorizontal: layout.contentPadding }]}>
            <Ionicons name="fitness-outline" size={48} color={colors.gray[400]} />
            <Text style={styles.emptyTitle}>Nenhum treino atribuído</Text>
            <Text style={styles.emptyText}>
              Quando seu treinador atribuir treinos, eles aparecerão aqui.
            </Text>
          </View>
        )}

        {dashboard.programs.length > 0 && (
          <View style={[styles.section, { paddingHorizontal: layout.contentPadding }]}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Meus Programas</Text>
              <TouchableOpacity onPress={() => navigation.navigate(Screens.PROGRAMS)}>
                <Text style={styles.seeAll}>Ver todos</Text>
              </TouchableOpacity>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {dashboard.programs.map((program) => (
                <TouchableOpacity
                  key={program.id}
                  style={[
                    styles.programCard,
                    { width: layout.programCardWidth, height: layout.programCardHeight },
                  ]}
                  onPress={() => navigation.navigate(Screens.PROGRAM_DETAIL, { id: program.id })}
                >
                  <AppImage
                    source={
                      program.cover_image
                        ? { uri: resolveMediaUrl(program.cover_image)! }
                        : Images.placeholder
                    }
                    style={styles.programImage}
                    resizeMode="cover"
                  />
                  <LinearGradient colors={['transparent', 'rgba(0,0,0,0.8)']} style={styles.programGradient}>
                    <Text style={styles.programTitle} numberOfLines={2}>{program.title}</Text>
                    {program.progress_percentage !== undefined && (
                      <View style={styles.progressContainer}>
                        <View style={styles.progressBar}>
                          <View
                            style={[styles.progressFill, { width: `${program.progress_percentage}%` }]}
                          />
                        </View>
                        <Text style={styles.progressText}>{program.progress_percentage}%</Text>
                      </View>
                    )}
                  </LinearGradient>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}

        {otherWorkouts.length > 0 && (
          <View style={[styles.section, { paddingHorizontal: layout.contentPadding }]}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Outros Treinos</Text>
              <TouchableOpacity onPress={() => navigation.navigate(Screens.WORKOUTS)}>
                <Text style={styles.seeAll}>Ver todos</Text>
              </TouchableOpacity>
            </View>
            {otherWorkouts.slice(0, 3).map((workout) => (
              <WorkoutCard
                key={workout.id}
                workout={workout}
                onPress={() => navigation.navigate(Screens.WORKOUT_DETAIL, { id: workout.id })}
              />
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
};

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.gray[50],
    },
    centered: {
      justifyContent: 'center',
      alignItems: 'center',
      gap: 12,
    },
    scrollView: {
      flex: 1,
    },
    loadingText: {
      fontSize: 14,
      color: colors.gray[500],
    },
    header: {
      backgroundColor: colors.white,
      paddingBottom: 20,
      paddingTop: 8,
      borderBottomWidth: 1,
      borderBottomColor: colors.gray[200],
    },
    headerTop: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 16,
      gap: 12,
    },
    headerTextWrap: {
      flex: 1,
      minWidth: 0,
    },
    greeting: {
      fontWeight: '700',
      color: colors.gray[900],
    },
    subGreeting: {
      fontSize: 14,
      color: colors.gray[500],
      marginTop: 4,
    },
    notificationButton: {
      width: 44,
      height: 44,
      backgroundColor: colors.gray[100],
      borderRadius: 22,
      justifyContent: 'center',
      alignItems: 'center',
      position: 'relative',
      flexShrink: 0,
    },
    notificationBadge: {
      position: 'absolute',
      top: -4,
      right: -4,
      backgroundColor: colors.primary[500],
      borderRadius: 10,
      minWidth: 20,
      height: 20,
      justifyContent: 'center',
      alignItems: 'center',
    },
    notificationBadgeText: {
      color: '#fff',
      fontSize: 10,
      fontWeight: '700',
    },
    streakCard: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.primary[50],
      padding: 16,
      borderRadius: 12,
      gap: 12,
      borderWidth: 1,
      borderColor: colors.primary[200],
    },
    streakInfo: {
      flex: 1,
    },
    streakValue: {
      fontSize: 20,
      fontWeight: '700',
      color: colors.gray[900],
    },
    streakLabel: {
      fontSize: 12,
      color: colors.gray[500],
    },
    quickActions: {
      marginBottom: 4,
    },
    quickActionsLabel: {
      fontSize: 12,
      fontWeight: '600',
      color: colors.gray[500],
      marginBottom: 8,
      textTransform: 'uppercase',
    },
    quickActionsRow: {
      flexDirection: 'row',
      gap: 10,
    },
    quickActionBtn: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      paddingVertical: 12,
      borderRadius: 12,
      backgroundColor: colors.gray[100],
      borderWidth: 1,
      borderColor: colors.gray[200],
    },
    quickActionText: {
      fontSize: 13,
      fontWeight: '600',
      color: colors.gray[800],
    },
    section: {
      marginTop: 24,
    },
    sectionHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 16,
      gap: 8,
    },
    sectionTitle: {
      fontSize: 20,
      fontWeight: '700',
      color: colors.gray[900],
      flexShrink: 1,
    },
    seeAll: {
      fontSize: 14,
      color: colors.primary[600],
      fontWeight: '600',
    },
    emptyCard: {
      marginTop: 20,
      padding: 32,
      backgroundColor: colors.white,
      borderRadius: 16,
      alignItems: 'center',
      borderWidth: 1,
      borderColor: colors.gray[200],
    },
    emptyTitle: {
      fontSize: 18,
      fontWeight: '700',
      color: colors.gray[900],
      marginTop: 16,
      textAlign: 'center',
    },
    emptyText: {
      fontSize: 14,
      color: colors.gray[500],
      textAlign: 'center',
      marginTop: 8,
      lineHeight: 22,
    },
    retryButton: {
      marginTop: 20,
      backgroundColor: colors.primary[600],
      paddingHorizontal: 20,
      paddingVertical: 12,
      borderRadius: 10,
    },
    retryButtonText: {
      color: '#fff',
      fontWeight: '600',
      fontSize: 14,
    },
    nextWorkoutCard: {
      borderRadius: 16,
      overflow: 'hidden',
      marginBottom: 8,
    },
    nextWorkoutImage: {
      width: '100%',
      height: '100%',
    },
    nextWorkoutGradient: {
      position: 'absolute',
      left: 0,
      right: 0,
      bottom: 0,
      top: 0,
      justifyContent: 'flex-end',
      padding: 16,
    },
    nextWorkoutContent: {
      gap: 8,
    },
    nextWorkoutTitle: {
      fontSize: 22,
      fontWeight: '700',
      color: '#fff',
    },
    nextWorkoutMeta: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
    },
    nextWorkoutMetaText: {
      color: '#fff',
      fontSize: 14,
      fontWeight: '500',
    },
    programCard: {
      borderRadius: 16,
      overflow: 'hidden',
      marginRight: 12,
    },
    programImage: {
      width: '100%',
      height: '100%',
    },
    programGradient: {
      position: 'absolute',
      left: 0,
      right: 0,
      bottom: 0,
      top: 0,
      justifyContent: 'flex-end',
      padding: 12,
    },
    programTitle: {
      fontSize: 16,
      fontWeight: '600',
      color: '#fff',
      marginBottom: 8,
    },
    progressContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    progressBar: {
      flex: 1,
      height: 4,
      backgroundColor: 'rgba(255,255,255,0.3)',
      borderRadius: 2,
      overflow: 'hidden',
    },
    progressFill: {
      height: '100%',
      backgroundColor: colors.accent[500],
    },
    progressText: {
      color: '#fff',
      fontSize: 12,
      fontWeight: '600',
    },
  });
}
