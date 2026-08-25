import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, FlatList, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { workoutService } from '@/services/workoutService';
import { WorkoutCard } from '@/components/WorkoutCard';
import { WorkoutLevels, WorkoutTypes, Colors } from '@/constants';
import type { Workout } from '@/types';
import { Ionicons } from '@expo/vector-icons';

export const WorkoutsScreen = ({ navigation }: any) => {
  const insets = useSafeAreaInsets();
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [filteredWorkouts, setFilteredWorkouts] = useState<Workout[]>([]);
  const [selectedLevel, setSelectedLevel] = useState<string | null>(null);
  const [selectedType, setSelectedType] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadWorkouts();
  }, []);

  useEffect(() => {
    filterWorkouts();
  }, [selectedLevel, selectedType, workouts]);

  const loadWorkouts = async () => {
    setError(null);
    try {
      const data = await workoutService.getWorkouts();
      setWorkouts(data);
    } catch (err) {
      setError('Não foi possível carregar os treinos. Verifique sua conexão.');
    } finally {
      setIsLoading(false);
    }
  };

  const filterWorkouts = () => {
    let filtered = workouts;
    
    if (selectedLevel) {
      filtered = filtered.filter(w => w.level === selectedLevel);
    }
    
    if (selectedType) {
      filtered = filtered.filter(w => w.type === selectedType);
    }
    
    setFilteredWorkouts(filtered);
  };

  const renderFilterChip = (label: string, value: string | null, current: string | null, onSelect: () => void) => (
    <TouchableOpacity
      style={[styles.filterChip, current === value && styles.filterChipActive]}
      onPress={onSelect}
    >
      <Text style={[styles.filterChipText, current === value && styles.filterChipTextActive]}>
        {label}
      </Text>
    </TouchableOpacity>
  );

  if (isLoading) {
    return (
      <View style={[styles.container, styles.centered, { paddingTop: insets.top }]}>
        <ActivityIndicator size="large" color={Colors.primary[600]} />
      </View>
    );
  }

  if (error) {
    return (
      <View style={[styles.container, styles.centered, { paddingTop: insets.top }]}>
        <Ionicons name="wifi-outline" size={48} color={Colors.gray[300]} />
        <Text style={styles.errorText}>{error}</Text>
        <TouchableOpacity style={styles.retryButton} onPress={loadWorkouts}>
          <Text style={styles.retryText}>Tentar novamente</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Text style={styles.title}>Biblioteca de Treinos</Text>
        <Text style={styles.subtitle}>{filteredWorkouts.length} treinos disponíveis</Text>
      </View>

      <ScrollView 
        style={styles.filtersContainer}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filtersContent}
      >
        <View style={styles.filterSection}>
          <Text style={styles.filterSectionTitle}>Nível</Text>
          <View style={styles.filterRow}>
            {renderFilterChip('Todos', null, selectedLevel, () => setSelectedLevel(null))}
            {renderFilterChip('Iniciante', 'iniciante', selectedLevel, () => setSelectedLevel('iniciante'))}
            {renderFilterChip('Intermediário', 'intermediario', selectedLevel, () => setSelectedLevel('intermediario'))}
            {renderFilterChip('Avançado', 'avancado', selectedLevel, () => setSelectedLevel('avancado'))}
          </View>
        </View>

        <View style={styles.filterSection}>
          <Text style={styles.filterSectionTitle}>Tipo</Text>
          <View style={styles.filterRow}>
            {renderFilterChip('Todos', null, selectedType, () => setSelectedType(null))}
            {renderFilterChip('Casa', 'casa', selectedType, () => setSelectedType('casa'))}
            {renderFilterChip('Academia', 'academia', selectedType, () => setSelectedType('academia'))}
            {renderFilterChip('HIIT', 'hiit', selectedType, () => setSelectedType('hiit'))}
          </View>
        </View>
      </ScrollView>

      <FlatList
        data={filteredWorkouts}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <WorkoutCard
            workout={item}
            onPress={() => navigation.navigate('workout-detail', { id: item.id })}
          />
        )}
        contentContainerStyle={[styles.list, filteredWorkouts.length === 0 && styles.listEmpty]}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Ionicons name="barbell-outline" size={48} color={Colors.gray[300]} />
            <Text style={styles.emptyTitle}>Nenhum treino encontrado</Text>
            <Text style={styles.emptySubtitle}>Tente ajustar os filtros ou aguarde seu treinador atribuir treinos.</Text>
          </View>
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.gray[50],
  },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 16,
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
  filtersContainer: {
    backgroundColor: Colors.white,
    paddingBottom: 16,
  },
  filtersContent: {
    paddingHorizontal: 20,
  },
  filterSection: {
    marginBottom: 12,
  },
  filterSectionTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.gray[500],
    marginBottom: 8,
    textTransform: 'uppercase',
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: Colors.gray[100],
  },
  filterChipActive: {
    backgroundColor: Colors.primary[600],
  },
  filterChipText: {
    fontSize: 14,
    color: Colors.gray[700],
    fontWeight: '500',
  },
  filterChipTextActive: {
    color: Colors.white,
  },
  list: {
    padding: 20,
  },
  listEmpty: {
    flexGrow: 1,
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
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 60,
    gap: 12,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: Colors.gray[700],
  },
  emptySubtitle: {
    fontSize: 14,
    color: Colors.gray[400],
    textAlign: 'center',
    lineHeight: 20,
    maxWidth: 260,
  },
});