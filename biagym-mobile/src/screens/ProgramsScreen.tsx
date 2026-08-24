import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { programService } from '@/services/programService';
import { Colors } from '@/constants';
import type { Program } from '@/types';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

export const ProgramsScreen = ({ navigation }: any) => {
  const insets = useSafeAreaInsets();
  const [programs, setPrograms] = useState<Program[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadPrograms();
  }, []);

  const loadPrograms = async () => {
    try {
      const data = await programService.getPrograms();
      setPrograms(data);
    } catch (error) {
      console.error('Error loading programs:', error);
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <Text style={styles.loadingText}>Carregando programas...</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Meus Programas</Text>
          <Text style={styles.subtitle}>
            {programs.length} {programs.length === 1 ? 'programa' : 'programas'} disponível
            {programs.length !== 1 ? 'eis' : ''}
          </Text>
        </View>

        {programs.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="barbell-outline" size={80} color={Colors.gray[300]} />
            <Text style={styles.emptyTitle}>Nenhum programa ainda</Text>
            <Text style={styles.emptyText}>
              Seu treinador ainda não atribuiu programas a você.
            </Text>
          </View>
        ) : (
          <View style={styles.programsGrid}>
            {programs.map((program) => (
              <TouchableOpacity
                key={program.id}
                style={styles.programCard}
                onPress={() => navigation.navigate('program-detail', { id: program.id })}
              >
                <View style={styles.imageContainer}>
                  <Image 
                    source={{ uri: program.cover_image || 'https://via.placeholder.com/300x400' }}
                    style={styles.programImage}
                    resizeMode="cover"
                  />
                  <LinearGradient colors={['transparent', 'rgba(0,0,0,0.8)']} style={styles.imageGradient}>
                    {/* Duration Badge */}
                    <View style={styles.durationBadge}>
                      <Ionicons name="calendar-outline" size={14} color={Colors.white} />
                      <Text style={styles.badgeText}>{program.duration_weeks} semanas</Text>
                    </View>

                    {/* Level Badge */}
                    <View style={styles.levelBadge}>
                      <Text style={styles.levelBadgeText}>
                        {program.level === 'iniciante' ? 'Iniciante' :
                         program.level === 'intermediario' ? 'Intermediário' : 'Avançado'}
                      </Text>
                    </View>

                    {/* Progress */}
                    {program.progress_percentage !== undefined && program.progress_percentage > 0 && (
                      <View style={styles.progressOverlay}>
                        <Text style={styles.progressPercentage}>{program.progress_percentage}%</Text>
                        <Text style={styles.progressLabel}>completo</Text>
                      </View>
                    )}
                  </LinearGradient>
                </View>

                <View style={styles.programContent}>
                  <Text style={styles.programTitle} numberOfLines={2}>
                    {program.title}
                  </Text>
                  <View style={styles.programMeta}>
                    <Ionicons name="fitness" size={16} color={Colors.gray[500]} />
                    <Text style={styles.metaText}>
                      {program.total_workouts} {program.total_workouts === 1 ? 'treino' : 'treinos'}
                    </Text>
                  </View>
                  
                  {program.description && (
                    <Text style={styles.programDescription} numberOfLines={2}>
                      {program.description}
                    </Text>
                  )}
                </View>

                <TouchableOpacity style={styles.arrowButton}>
                  <Ionicons name="chevron-forward" size={24} color={Colors.primary[600]} />
                </TouchableOpacity>
              </TouchableOpacity>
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
  loadingText: {
    flex: 1,
    textAlign: 'center',
    marginTop: 100,
    color: Colors.gray[500],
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
  programsGrid: {
    padding: 20,
    gap: 16,
  },
  programCard: {
    backgroundColor: Colors.white,
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: Colors.gray[900],
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  imageContainer: {
    height: 200,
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
    justifyContent: 'space-between',
    padding: 12,
  },
  durationBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    alignSelf: 'flex-start',
  },
  badgeText: {
    color: Colors.white,
    fontSize: 12,
    marginLeft: 4,
    fontWeight: '500',
  },
  levelBadge: {
    alignSelf: 'flex-end',
    backgroundColor: Colors.primary[600],
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  levelBadgeText: {
    color: Colors.white,
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  progressOverlay: {
    position: 'absolute',
    bottom: 12,
    right: 12,
    backgroundColor: Colors.accent[500],
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  progressPercentage: {
    color: Colors.white,
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
  },
  progressLabel: {
    color: Colors.white,
    fontSize: 10,
    textAlign: 'center',
  },
  programContent: {
    padding: 16,
  },
  programTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.gray[900],
    marginBottom: 8,
  },
  programMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 8,
  },
  metaText: {
    fontSize: 14,
    color: Colors.gray[500],
  },
  programDescription: {
    fontSize: 14,
    color: Colors.gray[600],
    lineHeight: 20,
  },
  arrowButton: {
    padding: 12,
  },
});