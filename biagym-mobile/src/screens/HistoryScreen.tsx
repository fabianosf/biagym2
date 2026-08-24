import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { progressService } from '@/services/progressService';
import { Colors } from '@/constants';
import type { WorkoutHistory } from '@/types';
import { Ionicons } from '@expo/vector-icons';

export const HistoryScreen = () => {
  const insets = useSafeAreaInsets();
  const [history, setHistory] = useState<WorkoutHistory>({});
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadHistory();
  }, []);

  const loadHistory = async () => {
    try {
      const data = await progressService.getHistory(30);
      setHistory(data);
    } catch (error) {
      console.error('Error loading history:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (date.toDateString() === today.toDateString()) {
      return 'Hoje';
    } else if (date.toDateString() === yesterday.toDateString()) {
      return 'Ontem';
    } else {
      return format(date, "dd 'de' MMMM", { locale: ptBR });
    }
  };

  const formatDuration = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    
    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    }
    return `${minutes}min`;
  };

  const getTotalDuration = (workouts: any[]) => {
    return workouts.reduce((sum, w) => sum + w.duration_seconds, 0);
  };

  const getTotalCalories = (workouts: any[]) => {
    return workouts.reduce((sum, w) => sum + (w.calories || 0), 0);
  };

  if (isLoading) {
    return (
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <Text>Carregando histórico...</Text>
      </View>
    );
  }

  const sortedDates = Object.keys(history).sort((a, b) => new Date(b).getTime() - new Date(a).getTime());

  return (
    <ScrollView style={[styles.container, { paddingTop: insets.top }]} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <Text style={styles.title}>Histórico de Treinos</Text>
        <Text style={styles.subtitle}>Últimos 30 dias</Text>
      </View>

      {sortedDates.length === 0 ? (
        <View style={styles.emptyState}>
          <Ionicons name="calendar-outline" size={80} color={Colors.gray[300]} />
          <Text style={styles.emptyTitle}>Nenhum treino registrado</Text>
          <Text style={styles.emptyText}>
            Comece a treinar para ver seu histórico aqui.
          </Text>
        </View>
      ) : (
        <View style={styles.historyList}>
          {sortedDates.map((date) => {
            const workouts = history[date];
            const totalDuration = getTotalDuration(workouts);
            const totalCalories = getTotalCalories(workouts);

            return (
              <View key={date} style={styles.dayCard}>
                <View style={styles.dayHeader}>
                  <Text style={styles.dayDate}>{formatDate(date)}</Text>
                  <View style={styles.dayStats}>
                    <View style={styles.statBadge}>
                      <Ionicons name="time-outline" size={14} color={Colors.white} />
                      <Text style={styles.statBadgeText}>{formatDuration(totalDuration)}</Text>
                    </View>
                    <View style={[styles.statBadge, styles.statBadgeSecondary]}>
                      <Ionicons name="flame-outline" size={14} color={Colors.white} />
                      <Text style={styles.statBadgeText}>{totalCalories}</Text>
                    </View>
                  </View>
                </View>

                <View style={styles.workoutList}>
                  {workouts.map((workout) => (
                    <View key={workout.id} style={styles.workoutItem}>
                      <View style={styles.workoutIcon}>
                        <Ionicons name="fitness" size={20} color={Colors.primary[600]} />
                      </View>
                      <View style={styles.workoutInfo}>
                        <Text style={styles.workoutTitle}>{workout.workout_title}</Text>
                        <Text style={styles.workoutTime}>
                          {format(new Date(workout.completed_at), 'HH:mm', { locale: ptBR })}
                        </Text>
                      </View>
                      <View style={styles.workoutStats}>
                        <Text style={styles.workoutDuration}>
                          {formatDuration(workout.duration_seconds)}
                        </Text>
                        {workout.calories > 0 && (
                          <Text style={styles.workoutCalories}>
                            {workout.calories} kcal
                          </Text>
                        )}
                      </View>
                    </View>
                  ))}
                </View>
              </View>
            );
          })}
        </View>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.gray[50],
  },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 20,
    paddingTop: 8,
    backgroundColor: Colors.white,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: Colors.gray[900],
  },
  subtitle: {
    fontSize: 14,
    color: Colors.gray[500],
    marginTop: 4,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
    marginTop: 60,
  },
  emptyTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: Colors.gray[700],
    marginTop: 20,
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 16,
    color: Colors.gray[500],
    textAlign: 'center',
    lineHeight: 24,
  },
  historyList: {
    padding: 20,
    gap: 16,
  },
  dayCard: {
    backgroundColor: Colors.white,
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: Colors.gray[900],
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  dayHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: Colors.gray[50],
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  dayDate: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.gray[900],
  },
  dayStats: {
    flexDirection: 'row',
    gap: 8,
  },
  statBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primary[600],
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    gap: 4,
  },
  statBadgeSecondary: {
    backgroundColor: Colors.orange[500],
  },
  statBadgeText: {
    color: Colors.white,
    fontSize: 12,
    fontWeight: '600',
  },
  workoutList: {
    padding: 12,
  },
  workoutItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    backgroundColor: Colors.gray[50],
    marginBottom: 8,
  },
  workoutIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.white,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  workoutInfo: {
    flex: 1,
  },
  workoutTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.gray[900],
    marginBottom: 2,
  },
  workoutTime: {
    fontSize: 12,
    color: Colors.gray[500],
  },
  workoutStats: {
    alignItems: 'flex-end',
  },
  workoutDuration: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.gray[900],
  },
  workoutCalories: {
    fontSize: 12,
    color: Colors.gray[500],
    marginTop: 2,
  },
});