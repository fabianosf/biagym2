import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { WorkoutMediaPreview } from '@/components/WorkoutMediaPreview';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { workoutService } from '@/services/workoutService';
import { Button } from '@/components/Button';
import { WorkoutTypes, Screens } from '@/constants';
import { useThemeColors, useThemedStyles } from '@/hooks/useThemedStyles';
import type { ThemeColors } from '@/theme';
import type { Workout } from '@/types';
import { Ionicons } from '@expo/vector-icons';

export const WorkoutDetailScreen = ({ route, navigation }: any) => {
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const styles = useThemedStyles(createStyles);
  const { id } = route.params;
  const [workout, setWorkout] = useState<Workout | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  React.useEffect(() => {
    loadWorkout();
  }, [id]);

  const loadWorkout = async () => {
    try {
      const data = await workoutService.getWorkoutById(id);
      setWorkout(data);
      setLoadError(null);
    } catch (error: unknown) {
      const status = (error as { response?: { status?: number } })?.response?.status;
      const detail = (error as { response?: { data?: { detail?: string } } })?.response?.data?.detail;
      if (status === 404 || status === 403) {
        setLoadError(detail || 'Você não tem acesso a este treino.');
      } else {
        setLoadError('Não foi possível carregar o treino.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleStartWorkout = () => {
    navigation.navigate(Screens.VIDEO_PLAYER, { workout });
  };

  const handleToggleFavorite = async () => {
    if (!workout) return;
    try {
      const result = await workoutService.toggleFavorite(workout.id);
      setWorkout({ ...workout, is_favorite: result.is_favorite });
    } catch (error) {
      console.error('Error toggling favorite:', error);
    }
  };

  if (isLoading) {
    return (
      <View style={[styles.container, styles.centered, { paddingTop: insets.top }]}>
        <ActivityIndicator size="large" color={colors.primary[500]} />
        <Text style={styles.loadingText}>Carregando...</Text>
      </View>
    );
  }

  if (loadError || !workout) {
    return (
      <View style={[styles.container, styles.centered, { paddingTop: insets.top, padding: 24 }]}>
        <Ionicons name="alert-circle-outline" size={48} color={colors.red[500]} />
        <Text style={styles.errorTitle}>
          {loadError?.startsWith('[') ? 'Erro ao carregar' : 'Treino indisponível'}
        </Text>
        <Text style={styles.loadingText}>{loadError || 'Treino não encontrado.'}</Text>
        <Button title="Voltar" onPress={() => navigation.goBack()} />
      </View>
    );
  }

  const levelColors: Record<string, string> = {
    iniciante: colors.green[500],
    intermediario: colors.orange[500],
    avancado: colors.red[500],
  };

  return (
    <ScrollView style={[styles.container, { paddingTop: insets.top }]} showsVerticalScrollIndicator={false}>
      <View style={styles.imageContainer}>
        <WorkoutMediaPreview workout={workout} style={styles.image} resizeMode="cover" />
        <LinearGradient colors={['transparent', 'rgba(0,0,0,0.6)']} style={styles.imageGradient}>
          <View style={styles.imageContent}>
            <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
              <Ionicons name="arrow-back" size={24} color="#fff" />
            </TouchableOpacity>
            <TouchableOpacity style={styles.favoriteButton} onPress={handleToggleFavorite}>
              <Ionicons
                name={workout.is_favorite ? 'heart' : 'heart-outline'}
                size={24}
                color={workout.is_favorite ? colors.primary[500] : '#fff'}
              />
            </TouchableOpacity>
          </View>
        </LinearGradient>
      </View>

      <View style={styles.content}>
        <View style={styles.headerSection}>
          <View style={[styles.levelBadge, { backgroundColor: levelColors[workout.level] || colors.gray[500] }]}>
            <Text style={styles.levelBadgeText}>
              {workout.level === 'iniciante' ? 'Iniciante' :
               workout.level === 'intermediario' ? 'Intermediário' : 'Avançado'}
            </Text>
          </View>
          <Text style={styles.title}>{workout.title}</Text>
        </View>

        <View style={styles.statsContainer}>
          <View style={styles.statItem}>
            <Ionicons name="time-outline" size={20} color={colors.primary[500]} />
            <Text style={styles.statValue}>{workout.duration_minutes} min</Text>
            <Text style={styles.statLabel}>Duração</Text>
          </View>
          {workout.calories_estimate && (
            <View style={styles.statItem}>
              <Ionicons name="flame-outline" size={20} color={colors.primary[500]} />
              <Text style={styles.statValue}>{workout.calories_estimate}</Text>
              <Text style={styles.statLabel}>Calorias</Text>
            </View>
          )}
          <View style={styles.statItem}>
            <Ionicons name="fitness-outline" size={20} color={colors.primary[500]} />
            <Text style={styles.statValue}>{WorkoutTypes[workout.type]}</Text>
            <Text style={styles.statLabel}>Tipo</Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Sobre o Treino</Text>
          <Text style={styles.description}>{workout.description}</Text>
        </View>

        {workout.instructions && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Instruções</Text>
            <Text style={styles.instructions}>{workout.instructions}</Text>
          </View>
        )}

        {workout.equipment && workout.equipment.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Equipamentos Necessários</Text>
            <View style={styles.equipmentContainer}>
              {workout.equipment.map((item, index) => (
                <View key={index} style={styles.equipmentTag}>
                  <Text style={styles.equipmentText}>{item}</Text>
                </View>
              ))}
            </View>
          </View>
        )}
      </View>

      <View style={[styles.bottomButton, { paddingBottom: insets.bottom + 16 }]}>
        <Button title="Iniciar Treino" onPress={handleStartWorkout} size="large" />
      </View>
    </ScrollView>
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
      textAlign: 'center',
    },
    errorTitle: {
      fontSize: 18,
      fontWeight: '700',
      color: colors.gray[900],
      textAlign: 'center',
    },
    imageContainer: {
      height: 280,
      position: 'relative',
      backgroundColor: colors.gray[200],
    },
    image: {
      width: '100%',
      height: '100%',
    },
    imageGradient: {
      position: 'absolute',
      left: 0,
      right: 0,
      bottom: 0,
      top: 0,
    },
    imageContent: {
      position: 'absolute',
      left: 0,
      right: 0,
      top: 0,
      flexDirection: 'row',
      justifyContent: 'space-between',
      padding: 20,
    },
    backButton: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: 'rgba(0,0,0,0.3)',
      justifyContent: 'center',
      alignItems: 'center',
    },
    favoriteButton: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: 'rgba(0,0,0,0.3)',
      justifyContent: 'center',
      alignItems: 'center',
    },
    content: {
      padding: 20,
    },
    headerSection: {
      marginBottom: 24,
    },
    levelBadge: {
      alignSelf: 'flex-start',
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 8,
      marginBottom: 12,
    },
    levelBadgeText: {
      color: '#fff',
      fontSize: 12,
      fontWeight: '600',
      textTransform: 'uppercase',
    },
    title: {
      fontSize: 28,
      fontWeight: '700',
      color: colors.gray[900],
    },
    statsContainer: {
      flexDirection: 'row',
      justifyContent: 'space-around',
      backgroundColor: colors.white,
      borderRadius: 16,
      padding: 20,
      marginBottom: 24,
      borderWidth: 1,
      borderColor: colors.gray[200],
    },
    statItem: {
      alignItems: 'center',
    },
    statValue: {
      fontSize: 18,
      fontWeight: '700',
      color: colors.gray[900],
      marginTop: 4,
    },
    statLabel: {
      fontSize: 12,
      color: colors.gray[500],
      marginTop: 2,
    },
    section: {
      marginBottom: 24,
    },
    sectionTitle: {
      fontSize: 18,
      fontWeight: '700',
      color: colors.gray[900],
      marginBottom: 12,
    },
    description: {
      fontSize: 16,
      color: colors.gray[600],
      lineHeight: 24,
    },
    instructions: {
      fontSize: 15,
      color: colors.gray[600],
      lineHeight: 22,
    },
    equipmentContainer: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
    },
    equipmentTag: {
      backgroundColor: colors.gray[100],
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: 8,
    },
    equipmentText: {
      fontSize: 14,
      color: colors.gray[700],
    },
    bottomButton: {
      paddingHorizontal: 20,
      marginTop: 16,
    },
  });
}
