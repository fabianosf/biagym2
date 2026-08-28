import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { workoutService } from '@/services/workoutService';
import { WorkoutCard } from '@/components/WorkoutCard';
import { Screens } from '@/constants';
import { useThemeColors, useThemedStyles } from '@/hooks/useThemedStyles';
import { useResponsive } from '@/hooks/useResponsive';
import { t } from '@/i18n';
import type { ThemeColors } from '@/theme';
import type { Workout } from '@/types';
import { Ionicons } from '@expo/vector-icons';

const LEVELS = [
  { key: null, label: t('workouts.all') },
  { key: 'iniciante', label: 'Iniciante' },
  { key: 'intermediario', label: 'Intermediário' },
  { key: 'avancado', label: 'Avançado' },
];

const TYPES = [
  { key: null, label: t('workouts.all') },
  { key: 'casa', label: 'Casa' },
  { key: 'academia', label: 'Academia' },
  { key: 'hiit', label: 'HIIT' },
];

export const WorkoutsScreen = ({ navigation }: any) => {
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const styles = useThemedStyles(createStyles);
  const layout = useResponsive();
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [selectedLevel, setSelectedLevel] = useState<string | null>(null);
  const [selectedType, setSelectedType] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadWorkouts = useCallback(async (refresh = false) => {
    if (refresh) setRefreshing(true);
    else setIsLoading(true);
    try {
      const data = await workoutService.getWorkouts();
      setWorkouts(data);
    } catch (error) {
      console.error('Error loading workouts:', error);
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadWorkouts();
    }, [loadWorkouts]),
  );

  const filteredWorkouts = workouts.filter((w) => {
    if (selectedLevel && w.level !== selectedLevel) return false;
    if (selectedType && w.type !== selectedType) return false;
    return true;
  });

  const handleFavoriteToggle = async (workout: Workout) => {
    setWorkouts((prev) =>
      prev.map((w) =>
        w.id === workout.id ? { ...w, is_favorite: !w.is_favorite } : w,
      ),
    );
    try {
      await workoutService.toggleFavorite(workout.id);
    } catch {
      setWorkouts((prev) =>
        prev.map((w) =>
          w.id === workout.id ? { ...w, is_favorite: workout.is_favorite } : w,
        ),
      );
    }
  };

  const renderChip = (
    label: string,
    active: boolean,
    onPress: () => void,
  ) => (
    <TouchableOpacity
      style={[styles.filterChip, active && styles.filterChipActive]}
      onPress={onPress}
    >
      <Text style={[styles.filterChipText, active && styles.filterChipTextActive]}>
        {label}
      </Text>
    </TouchableOpacity>
  );

  if (isLoading && !refreshing) {
    return (
      <View style={[styles.container, styles.centered, { paddingTop: insets.top }]}>
        <ActivityIndicator size="large" color={colors.primary[600]} />
        <Text style={styles.loadingText}>{t('workouts.loading')}</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={[styles.header, { paddingHorizontal: layout.contentPadding }]}>
        <Text style={styles.title}>{t('workouts.title')}</Text>
        <Text style={styles.subtitle}>
          {filteredWorkouts.length === 0
            ? t('workouts.empty')
            : `${filteredWorkouts.length} treino${filteredWorkouts.length !== 1 ? 's' : ''}`}
        </Text>
      </View>

      <View style={[styles.filtersWrap, { paddingHorizontal: layout.contentPadding }]}>
        <Text style={styles.filterSectionTitle}>{t('workouts.filterLevel')}</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow}>
          {LEVELS.map((item) =>
            renderChip(item.label, selectedLevel === item.key, () => setSelectedLevel(item.key)),
          )}
        </ScrollView>

        <Text style={[styles.filterSectionTitle, { marginTop: 10 }]}>{t('workouts.filterType')}</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow}>
          {TYPES.map((item) =>
            renderChip(item.label, selectedType === item.key, () => setSelectedType(item.key)),
          )}
        </ScrollView>
      </View>

      <FlatList
        data={filteredWorkouts}
        keyExtractor={(item) => item.id}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="barbell-outline" size={56} color={colors.gray[300]} />
            <Text style={styles.emptyText}>{t('workouts.empty')}</Text>
          </View>
        }
        renderItem={({ item }) => (
          <WorkoutCard
            workout={item}
            onPress={() => navigation.navigate(Screens.WORKOUT_DETAIL, { id: item.id })}
            onFavoriteToggle={() => handleFavoriteToggle(item)}
          />
        )}
        contentContainerStyle={[styles.list, { paddingHorizontal: layout.contentPadding }]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadWorkouts(true)}
            tintColor={colors.primary[600]}
            colors={[colors.primary[600]]}
          />
        }
      />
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
    loadingText: {
      fontSize: 14,
      color: colors.gray[500],
    },
    header: {
      paddingBottom: 12,
      paddingTop: 8,
      backgroundColor: colors.white,
      borderBottomWidth: 1,
      borderBottomColor: colors.gray[200],
    },
    title: {
      fontSize: 28,
      fontWeight: '700',
      color: colors.gray[900],
    },
    subtitle: {
      fontSize: 14,
      color: colors.gray[500],
      marginTop: 4,
    },
    filtersWrap: {
      backgroundColor: colors.white,
      paddingBottom: 14,
      borderBottomWidth: 1,
      borderBottomColor: colors.gray[200],
    },
    filterSectionTitle: {
      fontSize: 11,
      fontWeight: '700',
      color: colors.gray[500],
      marginBottom: 8,
      textTransform: 'uppercase',
    },
    filterRow: {
      flexDirection: 'row',
      gap: 8,
      paddingRight: 8,
    },
    filterChip: {
      paddingHorizontal: 14,
      paddingVertical: 8,
      borderRadius: 20,
      backgroundColor: colors.gray[100],
    },
    filterChipActive: {
      backgroundColor: colors.primary[600],
    },
    filterChipText: {
      fontSize: 13,
      color: colors.gray[700],
      fontWeight: '600',
    },
    filterChipTextActive: {
      color: '#fff',
    },
    list: {
      paddingTop: 16,
      paddingBottom: 32,
      flexGrow: 1,
    },
    empty: {
      padding: 48,
      alignItems: 'center',
      gap: 12,
    },
    emptyText: {
      color: colors.gray[500],
      textAlign: 'center',
      lineHeight: 22,
    },
  });
}
