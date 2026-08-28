import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { progressService } from '@/services/progressService';
import { useThemeColors, useThemedStyles } from '@/hooks/useThemedStyles';
import type { ThemeColors } from '@/theme';
import { shadow } from '@/utils/shadow';
import type { WorkoutHistory } from '@/types';
import { Ionicons } from '@expo/vector-icons';

// ─── Filter options ───────────────────────────────────────────────────────────
const FILTERS: { label: string; days: number }[] = [
  { label: '7 dias', days: 7 },
  { label: '30 dias', days: 30 },
  { label: '90 dias', days: 90 },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────
function formatDateHeader(dateString: string): string {
  const date = new Date(dateString + 'T12:00:00');
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);

  if (date.toDateString() === today.toDateString()) return 'Hoje';
  if (date.toDateString() === yesterday.toDateString()) return 'Ontem';
  return format(date, "EEEE, d 'de' MMMM", { locale: ptBR });
}

function formatDuration(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}min`;
  return `${seconds}s`;
}

function totalDuration(workouts: any[]): number {
  return workouts.reduce((s, w) => s + w.duration_seconds, 0);
}

function totalCalories(workouts: any[]): number {
  return workouts.reduce((s, w) => s + (w.calories || 0), 0);
}

// ─── Screen ───────────────────────────────────────────────────────────────────
export const HistoryScreen = () => {
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const styles = useThemedStyles(createStyles);
  const [history, setHistory] = useState<WorkoutHistory>({});
  const [activeDays, setActiveDays] = useState(30);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const loadHistory = useCallback(async (days: number, refresh = false) => {
    if (refresh) setIsRefreshing(true);
    else setIsLoading(true);
    try {
      const data = await progressService.getHistory(days);
      setHistory(data);
    } catch (err) {
      console.error('Error loading history:', err);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadHistory(activeDays);
  }, [activeDays, loadHistory]);

  const handleFilterChange = (days: number) => {
    if (days === activeDays) return;
    setActiveDays(days);
  };

  // Aggregate summary
  const sortedDates = Object.keys(history).sort(
    (a, b) => new Date(b).getTime() - new Date(a).getTime(),
  );
  const totalWorkoutsCount = sortedDates.reduce(
    (s, d) => s + history[d].length, 0,
  );
  const totalTimeSeconds = sortedDates.reduce(
    (s, d) => s + totalDuration(history[d]), 0,
  );
  const totalCals = sortedDates.reduce(
    (s, d) => s + totalCalories(history[d]), 0,
  );

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* ── Header ── */}
      <View style={styles.header}>
        <Text style={styles.title}>Histórico</Text>

        {/* Period filter pills */}
        <View style={styles.filterRow}>
          {FILTERS.map(f => (
            <TouchableOpacity
              key={f.days}
              style={[styles.filterPill, activeDays === f.days && styles.filterPillActive]}
              onPress={() => handleFilterChange(f.days)}
            >
              <Text
                style={[styles.filterText, activeDays === f.days && styles.filterTextActive]}
              >
                {f.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {isLoading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.primary[500]} />
          <Text style={styles.loadingText}>Carregando histórico...</Text>
        </View>
      ) : sortedDates.length === 0 ? (
        /* ── Empty state ── */
        <View style={styles.centered}>
          <Ionicons name="calendar-outline" size={72} color={colors.gray[300]} />
          <Text style={styles.emptyTitle}>Nenhum treino registrado</Text>
          <Text style={styles.emptyText}>
            Nenhum treino nos últimos {activeDays} dias.{'\n'}
            Complete um treino para ver aqui!
          </Text>
        </View>
      ) : (
        <ScrollView showsVerticalScrollIndicator={false}>
          {/* ── Summary banner ── */}
          <View style={styles.summaryBanner}>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryValue}>{totalWorkoutsCount}</Text>
              <Text style={styles.summaryLabel}>Treinos</Text>
            </View>
            <View style={styles.summarySep} />
            <View style={styles.summaryItem}>
              <Text style={styles.summaryValue}>{formatDuration(totalTimeSeconds)}</Text>
              <Text style={styles.summaryLabel}>Tempo</Text>
            </View>
            <View style={styles.summarySep} />
            <View style={styles.summaryItem}>
              <Text style={styles.summaryValue}>{totalCals}</Text>
              <Text style={styles.summaryLabel}>Calorias</Text>
            </View>
          </View>

          {/* ── Day cards ── */}
          <View style={styles.list}>
            {sortedDates.map(date => {
              const workouts = history[date];
              const dur = totalDuration(workouts);
              const cals = totalCalories(workouts);

              return (
                <View key={date} style={styles.dayCard}>
                  {/* Day header */}
                  <View style={styles.dayHeader}>
                    <Text style={styles.dayDate}>{formatDateHeader(date)}</Text>
                    <View style={styles.dayBadges}>
                      <View style={styles.badge}>
                        <Ionicons name="time-outline" size={13} color="#fff" />
                        <Text style={styles.badgeText}>{formatDuration(dur)}</Text>
                      </View>
                      {cals > 0 && (
                        <View style={[styles.badge, styles.badgeOrange]}>
                          <Ionicons name="flame-outline" size={13} color="#fff" />
                          <Text style={styles.badgeText}>{cals} kcal</Text>
                        </View>
                      )}
                    </View>
                  </View>

                  {/* Workout items */}
                  <View style={styles.workoutList}>
                    {workouts.map((w, idx) => (
                      <View
                        key={w.id}
                        style={[
                          styles.workoutRow,
                          idx < workouts.length - 1 && styles.workoutRowBorder,
                        ]}
                      >
                        <View style={styles.workoutIcon}>
                          <Ionicons name="fitness" size={18} color={colors.primary[600]} />
                        </View>
                        <View style={styles.workoutInfo}>
                          <Text style={styles.workoutTitle} numberOfLines={1}>
                            {w.workout_title}
                          </Text>
                          <Text style={styles.workoutTime}>
                            {format(new Date(w.completed_at), 'HH:mm', { locale: ptBR })}
                          </Text>
                        </View>
                        <View style={styles.workoutRight}>
                          <Text style={styles.workoutDur}>
                            {formatDuration(w.duration_seconds)}
                          </Text>
                          {w.calories > 0 && (
                            <Text style={styles.workoutCals}>{w.calories} kcal</Text>
                          )}
                        </View>
                      </View>
                    ))}
                  </View>
                </View>
              );
            })}

            {/* Bottom padding */}
            <View style={{ height: 24 }} />
          </View>
        </ScrollView>
      )}
    </View>
  );
};

// ─── Styles ───────────────────────────────────────────────────────────────────
const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.gray[50],
  },
  header: {
    backgroundColor: colors.white,
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray[100],
  },
  title: {
    fontSize: 26,
    fontWeight: '700',
    color: colors.gray[900],
    marginBottom: 12,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
  },
  filterPill: {
    paddingHorizontal: 16,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: colors.gray[100],
  },
  filterPillActive: {
    backgroundColor: colors.primary[600],
  },
  filterText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.gray[600],
  },
  filterTextActive: {
    color: colors.white,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
    padding: 32,
  },
  loadingText: {
    fontSize: 14,
    color: colors.gray[500],
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.gray[700],
    textAlign: 'center',
  },
  emptyText: {
    fontSize: 14,
    color: colors.gray[500],
    textAlign: 'center',
    lineHeight: 22,
  },
  summaryBanner: {
    flexDirection: 'row',
    backgroundColor: colors.primary[600],
    marginHorizontal: 20,
    marginTop: 20,
    borderRadius: 14,
    paddingVertical: 16,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  summaryItem: {
    alignItems: 'center',
    flex: 1,
  },
  summaryValue: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.white,
  },
  summaryLabel: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.75)',
    marginTop: 2,
  },
  summarySep: {
    width: 1,
    height: 40,
    backgroundColor: 'rgba(255,255,255,0.25)',
  },
  list: {
    padding: 20,
    paddingTop: 12,
    gap: 12,
  },
  dayCard: {
    backgroundColor: colors.white,
    borderRadius: 14,
    overflow: 'hidden',
    ...shadow({ offsetY: 1, opacity: 0.07, radius: 6, elevation: 2 }),
  },
  dayHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.gray[50],
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray[100],
  },
  dayDate: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.gray[900],
    textTransform: 'capitalize',
  },
  dayBadges: {
    flexDirection: 'row',
    gap: 6,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary[600],
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    gap: 3,
  },
  badgeOrange: {
    backgroundColor: colors.orange[500],
  },
  badgeText: {
    color: colors.white,
    fontSize: 11,
    fontWeight: '600',
  },
  workoutList: {
    paddingVertical: 4,
  },
  workoutRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  workoutRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.gray[100],
  },
  workoutIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.primary[50],
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  workoutInfo: {
    flex: 1,
  },
  workoutTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.gray[900],
  },
  workoutTime: {
    fontSize: 12,
    color: colors.gray[500],
    marginTop: 1,
  },
  workoutRight: {
    alignItems: 'flex-end',
  },
  workoutDur: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.gray[800],
  },
  workoutCals: {
    fontSize: 11,
    color: colors.gray[500],
    marginTop: 2,
  },
});
