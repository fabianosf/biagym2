import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Share } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuthStore } from '@/store/authStore';
import { workoutService } from '@/services/workoutService';
import { Button } from '@/components/Button';
import { Screens } from '@/constants';
import { useThemeColors, useThemedStyles } from '@/hooks/useThemedStyles';
import type { ThemeColors } from '@/theme';
import { shadow } from '@/utils/shadow';
import type { Workout } from '@/types';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

export const WorkoutCompleteScreen = ({ route, navigation }: any) => {
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const styles = useThemedStyles(createStyles);
  const { workout, durationSeconds, calories } = route.params;
  const user = useAuthStore(state => state.user);
  const refreshUser = useAuthStore(state => state.refreshUser);
  const [isFavorited, setIsFavorited] = useState(workout.is_favorite || false);
  const [streak, setStreak] = useState(user?.current_streak || 0);

  useEffect(() => {
    refreshUser().catch(() => null);
  }, []);

  useEffect(() => {
    if (user?.current_streak !== undefined) {
      setStreak(user.current_streak);
    }
  }, [user?.current_streak]);

  const handleToggleFavorite = async () => {
    try {
      const result = await workoutService.toggleFavorite(workout.id);
      setIsFavorited(result.is_favorite);
    } catch (error) {
      console.error('Error toggling favorite:', error);
    }
  };

  const handleShare = async () => {
    try {
      await Share.share({
        message: `Completei o treino "${workout.title}" de ${workout.duration_minutes} minutos no BiaGym! 🏋️`,
      });
    } catch (error) {
      console.error('Error sharing:', error);
    }
  };

  const handleBackToHome = () => {
    navigation.navigate('tabs', { screen: Screens.HOME });
  };

  const handleGoToWorkouts = () => {
    navigation.navigate('tabs', { screen: Screens.WORKOUTS });
  };

  const formatTime = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;

    if (hours > 0) {
      return `${hours}h ${minutes}m ${secs}s`;
    } else if (minutes > 0) {
      return `${minutes}m ${secs}s`;
    }
    return `${secs}s`;
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Header with Celebration */}
        <View style={styles.header}>
          <LinearGradient 
            colors={[colors.primary[600], colors.primary[700]]} 
            style={styles.headerGradient}
          >
            <View style={styles.celebrationIcon}>
              <Ionicons name="trophy" size={64} color="#fff" />
            </View>
            <Text style={styles.title}>Parabéns!</Text>
            <Text style={styles.subtitle}>Treino concluído com sucesso</Text>
          </LinearGradient>
        </View>

        {/* Stats Cards */}
        <View style={styles.statsContainer}>
          <View style={styles.statCard}>
            <Ionicons name="time" size={32} color={colors.primary[500]} />
            <Text style={styles.statValue}>{formatTime(durationSeconds)}</Text>
            <Text style={styles.statLabel}>Tempo Total</Text>
          </View>

          <View style={styles.statCard}>
            <Ionicons name="flame" size={32} color={colors.orange[500]} />
            <Text style={styles.statValue}>{calories || 0}</Text>
            <Text style={styles.statLabel}>Calorias</Text>
          </View>

          <View style={styles.statCard}>
            <Ionicons name="fitness" size={32} color={colors.accent[500]} />
            <Text style={styles.statValue}>{workout.duration_minutes} min</Text>
            <Text style={styles.statLabel}>Duração Prevista</Text>
          </View>
        </View>

        {/* Workout Info */}
        <View style={styles.workoutInfo}>
          <Text style={styles.sectionTitle}>{workout.title}</Text>
          <View style={styles.workoutTags}>
            <View style={styles.tag}>
              <Text style={styles.tagText}>
                {workout.level === 'iniciante' ? 'Iniciante' :
                 workout.level === 'intermediario' ? 'Intermediário' : 'Avançado'}
              </Text>
            </View>
            <View style={styles.tag}>
              <Text style={styles.tagText}>{workout.type}</Text>
            </View>
          </View>
        </View>

        {/* Streak Info */}
        {streak > 0 && (
          <View style={styles.streakCard}>
            <Ionicons name="flame" size={28} color={colors.primary[500]} />
            <View style={styles.streakContent}>
              <Text style={styles.streakTitle}>Você está em dia!</Text>
              <Text style={styles.streakText}>
                Sequência de {streak} {streak === 1 ? 'dia' : 'dias'} consecutivos 🔥
              </Text>
            </View>
          </View>
        )}

        {/* Action Buttons */}
        <View style={styles.actions}>
          <TouchableOpacity 
            style={[styles.actionButton, isFavorited && styles.actionButtonActive]}
            onPress={handleToggleFavorite}
          >
            <Ionicons 
              name={isFavorited ? 'heart' : 'heart-outline'} 
              size={24} 
              color={isFavorited ? '#fff' : colors.primary[600]} 
            />
            <Text style={[styles.actionButtonText, isFavorited && styles.actionButtonTextActive]}>
              {isFavorited ? 'Favoritado' : 'Favoritar'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.actionButton} onPress={handleShare}>
            <Ionicons name="share-social" size={24} color={colors.primary[600]} />
            <Text style={styles.actionButtonText}>Compartilhar</Text>
          </TouchableOpacity>
        </View>

        {/* Motivational Message */}
        <View style={styles.motivationCard}>
          <Ionicons name="bicycle" size={40} color={colors.primary[500]} />
          <Text style={styles.motivationText}>
            Continue assim! Cada treino te aproxima dos seus objetivos 💪
          </Text>
        </View>
      </ScrollView>

      {/* Bottom Navigation */}
      <View style={[styles.bottomActions, { paddingBottom: insets.bottom + 16 }]}>
        <Button
          title="Voltar para Home"
          onPress={handleBackToHome}
          variant="secondary"
          style={styles.bottomButton}
        />
        <Button
          title="Ver Mais Treinos"
          onPress={handleGoToWorkouts}
          style={styles.bottomButton}
        />
      </View>
    </View>
  );
};

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.gray[50],
  },
  scrollView: {
    flex: 1,
  },
  header: {
    paddingTop: 20,
    paddingBottom: 40,
  },
  headerGradient: {
    paddingHorizontal: 20,
    paddingTop: 40,
    paddingBottom: 40,
    alignItems: 'center',
  },
  celebrationIcon: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  title: {
    fontSize: 32,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 18,
    color: 'rgba(255,255,255,0.8)',
    textAlign: 'center',
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginHorizontal: 20,
    marginTop: -20,
  },
  statCard: {
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    width: '30%',
    borderWidth: 1,
    borderColor: colors.gray[200],
    ...shadow({ opacity: 0.1, elevation: 3 }),
  },
  statValue: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.gray[900],
    marginTop: 8,
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: colors.gray[500],
    textAlign: 'center',
  },
  workoutInfo: {
    margin: 20,
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: colors.gray[200],
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.gray[900],
    marginBottom: 12,
  },
  workoutTags: {
    flexDirection: 'row',
    gap: 8,
  },
  tag: {
    backgroundColor: colors.gray[100],
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  tagText: {
    fontSize: 14,
    color: colors.gray[700],
    fontWeight: '500',
  },
  streakCard: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 20,
    backgroundColor: colors.primary[50],
    borderRadius: 12,
    padding: 16,
    gap: 12,
  },
  streakContent: {
    flex: 1,
  },
  streakTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.gray[900],
    marginBottom: 4,
  },
  streakText: {
    fontSize: 14,
    color: colors.gray[600],
  },
  actions: {
    flexDirection: 'row',
    marginHorizontal: 20,
    marginBottom: 20,
    gap: 12,
  },
  actionButton: {
    flex: 1,
    backgroundColor: colors.white,
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 2,
    borderColor: colors.gray[200],
  },
  actionButtonActive: {
    backgroundColor: colors.primary[600],
    borderColor: colors.primary[600],
  },
  actionButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.gray[700],
  },
  actionButtonTextActive: {
    color: colors.white,
  },
  motivationCard: {
    flexDirection: 'row',
    marginHorizontal: 20,
    marginBottom: 20,
    backgroundColor: colors.accent[50],
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    gap: 12,
  },
  motivationText: {
    flex: 1,
    fontSize: 15,
    color: colors.gray[700],
    fontWeight: '500',
  },
  bottomActions: {
    paddingHorizontal: 20,
    gap: 12,
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.gray[200],
  },
  bottomButton: {
    flex: 1,
  },
});