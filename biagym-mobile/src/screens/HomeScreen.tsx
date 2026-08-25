import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, FlatList, ActivityIndicator, RefreshControl } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuthStore } from '@/store/authStore';
import { dashboardService } from '@/services/dashboardService';
import { Button } from '@/components/Button';
import { WorkoutCard } from '@/components/WorkoutCard';
import { Colors, Screens } from '@/constants';
import type { StudentDashboard, Workout, Program } from '@/types';
import { Ionicons } from '@expo/vector-icons';

export const HomeScreen = ({ navigation }: any) => {
  const insets = useSafeAreaInsets();
  const user = useAuthStore(state => state.user);
  const [dashboard, setDashboard] = useState<StudentDashboard | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadDashboard();
  }, []);

  const loadDashboard = async () => {
    setError(null);
    try {
      const data = await dashboardService.getDashboard();
      setDashboard(data);
    } catch (err) {
      setError('Não foi possível carregar. Verifique sua conexão.');
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadDashboard();
  };

  if (isLoading) {
    return (
      <View style={[styles.container, styles.centered, { paddingTop: insets.top }]}>
        <ActivityIndicator size="large" color={Colors.primary[600]} />
      </View>
    );
  }

  if (error || !dashboard) {
    return (
      <View style={[styles.container, styles.centered, { paddingTop: insets.top }]}>
        <Ionicons name="wifi-outline" size={48} color={Colors.gray[300]} />
        <Text style={styles.errorText}>{error ?? 'Erro ao carregar.'}</Text>
        <TouchableOpacity style={styles.retryButton} onPress={loadDashboard}>
          <Text style={styles.retryText}>Tentar novamente</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerTop}>
            <View>
              <Text style={styles.greeting}>Olá, {user?.first_name || 'Atleta'}! 👋</Text>
              <Text style={styles.subGreeting}>Vamos treinar hoje?</Text>
            </View>
            <TouchableOpacity 
              style={styles.notificationButton}
              onPress={() => navigation.navigate(Screens.NOTIFICATIONS)}
            >
              <Ionicons name="notifications-outline" size={24} color={Colors.gray[700]} />
              {dashboard.unread_notifications > 0 && (
                <View style={styles.notificationBadge}>
                  <Text style={styles.notificationBadgeText}>{dashboard.unread_notifications}</Text>
                </View>
              )}
            </TouchableOpacity>
          </View>

          {/* Streak */}
          {dashboard.stats.current_streak > 0 && (
            <View style={styles.streakCard}>
              <Ionicons name="flame" size={24} color={Colors.primary[500]} />
              <View style={styles.streakInfo}>
                <Text style={styles.streakValue}>{dashboard.stats.current_streak} dias</Text>
                <Text style={styles.streakLabel}>Sequência atual</Text>
              </View>
            </View>
          )}
        </View>

        {/* Next Workout */}
        {dashboard.next_workout && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Próximo Treino</Text>
            </View>
            <TouchableOpacity
              style={styles.nextWorkoutCard}
              onPress={() => navigation.navigate(Screens.WORKOUT_DETAIL, { id: dashboard.next_workout.id })}
            >
              <Image 
                source={{ uri: dashboard.next_workout.thumbnail_url || 'https://via.placeholder.com/300x200' }}
                style={styles.nextWorkoutImage}
              />
              <LinearGradient colors={['transparent', 'rgba(0,0,0,0.8)']} style={styles.nextWorkoutGradient}>
                <View style={styles.nextWorkoutContent}>
                  <Text style={styles.nextWorkoutTitle}>{dashboard.next_workout.title}</Text>
                  <View style={styles.nextWorkoutMeta}>
                    <Ionicons name="time-outline" size={16} color={Colors.white} />
                    <Text style={styles.nextWorkoutMetaText}>{dashboard.next_workout.duration_minutes} min</Text>
                  </View>
                </View>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        )}

        {/* Programs */}
        {dashboard.programs.length > 0 && (
          <View style={styles.section}>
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
                  style={styles.programCard}
                  onPress={() => navigation.navigate(Screens.PROGRAM_DETAIL, { id: program.id })}
                >
                  <Image 
                    source={{ uri: program.cover_image || 'https://via.placeholder.com/200x250' }}
                    style={styles.programImage}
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

        {/* Recent Workouts */}
        {dashboard.workouts.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Meus Treinos</Text>
              <TouchableOpacity onPress={() => navigation.navigate(Screens.WORKOUTS)}>
                <Text style={styles.seeAll}>Ver todos</Text>
              </TouchableOpacity>
            </View>
            {dashboard.workouts.slice(0, 3).map((workout) => (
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

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.gray[50],
  },
  scrollView: {
    flex: 1,
  },
  header: {
    backgroundColor: Colors.white,
    paddingHorizontal: 20,
    paddingBottom: 20,
    paddingTop: 8,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  greeting: {
    fontSize: 24,
    fontWeight: '700',
    color: Colors.gray[900],
  },
  subGreeting: {
    fontSize: 14,
    color: Colors.gray[500],
    marginTop: 4,
  },
  notificationButton: {
    width: 44,
    height: 44,
    backgroundColor: Colors.gray[100],
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  notificationBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: Colors.primary[500],
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  notificationBadgeText: {
    color: Colors.white,
    fontSize: 10,
    fontWeight: '700',
  },
  streakCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primary[50],
    padding: 16,
    borderRadius: 12,
    gap: 12,
  },
  streakInfo: {
    flex: 1,
  },
  streakValue: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.gray[900],
  },
  streakLabel: {
    fontSize: 12,
    color: Colors.gray[500],
  },
  section: {
    marginTop: 24,
    paddingHorizontal: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.gray[900],
  },
  seeAll: {
    fontSize: 14,
    color: Colors.primary[600],
    fontWeight: '600',
  },
  nextWorkoutCard: {
    height: 200,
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
    color: Colors.white,
  },
  nextWorkoutMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  nextWorkoutMetaText: {
    color: Colors.white,
    fontSize: 14,
    fontWeight: '500',
  },
  programCard: {
    width: 200,
    height: 280,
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
    color: Colors.white,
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
    backgroundColor: Colors.accent[500],
  },
  progressText: {
    color: Colors.white,
    fontSize: 12,
    fontWeight: '600',
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  errorText: {
    fontSize: 15,
    color: Colors.gray[500],
    textAlign: 'center',
    marginTop: 12,
    marginBottom: 20,
  },
  retryButton: {
    paddingHorizontal: 24,
    paddingVertical: 10,
    backgroundColor: Colors.primary[600],
    borderRadius: 20,
  },
  retryText: {
    color: Colors.white,
    fontWeight: '600',
    fontSize: 14,
  },
});