import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { programService, workoutService } from '@/services/programService';
import { WorkoutCard } from '@/components/WorkoutCard';
import { Button } from '@/components/Button';
import { Colors, WorkoutLevels } from '@/constants';
import type { Program, Workout } from '@/types';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

export const ProgramDetailScreen = ({ route, navigation }: any) => {
  const insets = useSafeAreaInsets();
  const { id } = route.params;
  const [program, setProgram] = useState<Program | null>(null);
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadProgramData();
  }, [id]);

  const loadProgramData = async () => {
    try {
      const [programData, workoutsData] = await Promise.all([
        programService.getProgramById(id),
        programService.getProgramWorkouts(id),
      ]);
      setProgram(programData);
      setWorkouts(workoutsData);
    } catch (error) {
      console.error('Error loading program:', error);
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading || !program) {
    return (
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <Text>Carregando...</Text>
      </View>
    );
  }

  const completedWorkouts = workouts.filter(w => w.is_completed).length;
  const progress = workouts.length > 0 ? (completedWorkouts / workouts.length) * 100 : 0;

  return (
    <ScrollView style={[styles.container, { paddingTop: insets.top }]} showsVerticalScrollIndicator={false}>
      {/* Header Image */}
      <View style={styles.imageContainer}>
        <Image 
          source={{ uri: program.cover_image || 'https://via.placeholder.com/400x300' }}
          style={styles.programImage}
          resizeMode="cover"
        />
        <LinearGradient colors={['transparent', 'rgba(0,0,0,0.8)']} style={styles.imageGradient}>
          <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
            <Ionicons name="arrow-back" size={24} color={Colors.white} />
          </TouchableOpacity>
          <View style={styles.headerContent}>
            <View style={[styles.levelBadge, { backgroundColor: Colors.primary[600] }]}>
              <Text style={styles.levelBadgeText}>
                {WorkoutLevels[program.level] || program.level}
              </Text>
            </View>
            <Text style={styles.programTitle}>{program.title}</Text>
          </View>
        </LinearGradient>
      </View>

      {/* Program Info */}
      <View style={styles.content}>
        {/* Progress */}
        <View style={styles.progressCard}>
          <View style={styles.progressHeader}>
            <Text style={styles.progressTitle}>Seu Progresso</Text>
            <Text style={styles.progressPercentage}>{Math.round(progress)}%</Text>
          </View>
          <View style={styles.progressBar}>
            <View style={[styles.progressFill, { width: `${progress}%` }]} />
          </View>
          <Text style={styles.progressText}>
            {completedWorkouts} de {workouts.length} treinos concluídos
          </Text>
        </View>

        {/* Stats */}
        <View style={styles.statsContainer}>
          <View style={styles.statItem}>
            <Ionicons name="calendar-outline" size={24} color={Colors.primary[500]} />
            <Text style={styles.statValue}>{program.duration_weeks}</Text>
            <Text style={styles.statLabel}>Semanas</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Ionicons name="fitness-outline" size={24} color={Colors.primary[500]} />
            <Text style={styles.statValue}>{program.total_workouts}</Text>
            <Text style={styles.statLabel}>Treinos</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Ionicons name="time-outline" size={24} color={Colors.primary[500]} />
            <Text style={styles.statValue}>
              {Math.round(workouts.reduce((sum, w) => sum + w.duration_minutes, 0))}
            </Text>
            <Text style={styles.statLabel}>Min Total</Text>
          </View>
        </View>

        {/* Description */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Sobre o Programa</Text>
          <Text style={styles.description}>{program.description}</Text>
        </View>

        {/* Workouts List */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Treinos</Text>
            <Text style={styles.workoutCount}>{workouts.length}</Text>
          </View>
          
          {workouts.length === 0 ? (
            <View style={styles.emptyWorkouts}>
              <Ionicons name="barbell-outline" size={48} color={Colors.gray[300]} />
              <Text style={styles.emptyWorkoutsText}>Nenhum treino neste programa</Text>
            </View>
          ) : (
            workouts.map((workout, index) => (
              <TouchableOpacity
                key={workout.id}
                style={[
                  styles.workoutItem,
                  workout.is_completed && styles.workoutItemCompleted
                ]}
                onPress={() => navigation.navigate('workout-detail', { id: workout.id })}
              >
                <View style={styles.workoutNumber}>
                  {workout.is_completed ? (
                    <Ionicons name="checkmark" size={24} color={Colors.white} />
                  ) : (
                    <Text style={styles.workoutNumberText}>{index + 1}</Text>
                  )}
                </View>
                <View style={styles.workoutInfo}>
                  <Text 
                    style={[
                      styles.workoutTitle, 
                      workout.is_completed && styles.workoutTitleCompleted
                    ]}
                  >
                    {workout.title}
                  </Text>
                  <View style={styles.workoutMeta}>
                    <View style={styles.metaTag}>
                      <Ionicons name="time-outline" size={14} color={Colors.gray[500]} />
                      <Text style={styles.metaText}>{workout.duration_minutes} min</Text>
                    </View>
                    <View style={styles.metaTag}>
                      <Ionicons name="fitness-outline" size={14} color={Colors.gray[500]} />
                      <Text style={styles.metaText}>{workout.type}</Text>
                    </View>
                  </View>
                </View>
                <Ionicons 
                  name="chevron-forward" 
                  size={24} 
                  color={workout.is_completed ? Colors.accent[500] : Colors.gray[400]} 
                />
              </TouchableOpacity>
            ))
          )}
        </View>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  imageContainer: {
    height: 280,
    position: 'relative',
  },
  programImage: {
    width: '100%',
    height: '100%',
  },
  imageGradient: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    justifyContent: 'flex-end',
    padding: 20,
  },
  backButton: {
    position: 'absolute',
    top: 12,
    left: 12,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.3)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerContent: {
    marginBottom: 8,
  },
  levelBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    marginBottom: 12,
  },
  levelBadgeText: {
    color: Colors.white,
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  programTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: Colors.white,
  },
  content: {
    padding: 20,
  },
  progressCard: {
    backgroundColor: Colors.gray[50],
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  progressTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.gray[900],
  },
  progressPercentage: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.primary[600],
  },
  progressBar: {
    height: 8,
    backgroundColor: Colors.gray[200],
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 8,
  },
  progressFill: {
    height: '100%',
    backgroundColor: Colors.primary[600],
  },
  progressText: {
    fontSize: 14,
    color: Colors.gray[600],
    textAlign: 'center',
  },
  statsContainer: {
    flexDirection: 'row',
    backgroundColor: Colors.gray[50],
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    justifyContent: 'space-around',
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 24,
    fontWeight: '700',
    color: Colors.gray[900],
    marginTop: 4,
    marginBottom: 2,
  },
  statLabel: {
    fontSize: 12,
    color: Colors.gray[500],
  },
  statDivider: {
    width: 1,
    backgroundColor: Colors.gray[200],
  },
  section: {
    marginBottom: 24,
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
  workoutCount: {
    fontSize: 14,
    color: Colors.gray[500],
    fontWeight: '500',
  },
  description: {
    fontSize: 15,
    color: Colors.gray[600],
    lineHeight: 22,
  },
  emptyWorkouts: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyWorkoutsText: {
    fontSize: 16,
    color: Colors.gray[500],
    marginTop: 12,
  },
  workoutItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.white,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 2,
    borderColor: Colors.gray[200],
  },
  workoutItemCompleted: {
    backgroundColor: Colors.accent[50],
    borderColor: Colors.accent[200],
  },
  workoutNumber: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.gray[200],
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  workoutNumberText: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.gray[700],
  },
  workoutInfo: {
    flex: 1,
  },
  workoutTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.gray[900],
    marginBottom: 6,
  },
  workoutTitleCompleted: {
    color: Colors.gray[500],
    textDecorationLine: 'line-through',
  },
  workoutMeta: {
    flexDirection: 'row',
    gap: 12,
  },
  metaTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    fontSize: 12,
    color: Colors.gray[500],
  },
});