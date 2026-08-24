import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, FlatList } from 'react-native';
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

  useEffect(() => {
    loadWorkouts();
  }, []);

  useEffect(() => {
    filterWorkouts();
  }, [selectedLevel, selectedType, workouts]);

  const loadWorkouts = async () => {
    try {
      const data = await workoutService.getWorkouts();
      setWorkouts(data);
    } catch (error) {
      console.error('Error loading workouts:', error);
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
    return <View style={[styles.container, { paddingTop: insets.top }]}><Text>Carregando...</Text></View>;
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
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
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
});