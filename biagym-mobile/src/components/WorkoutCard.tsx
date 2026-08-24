import React from 'react';
import { View, Text, Image, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import type { Workout } from '@/types';
import { Colors, WorkoutTypes } from '@/constants';

interface WorkoutCardProps {
  workout: Workout;
  onPress: () => void;
}

export const WorkoutCard: React.FC<WorkoutCardProps> = ({ workout, onPress }) => {
  return (
    <TouchableOpacity onPress={onPress} style={styles.container}>
      <View style={styles.imageContainer}>
        <Image 
          source={{ uri: workout.thumbnail_url || workout.program_cover || 'https://via.placeholder.com/400x300' }} 
          style={styles.image}
          resizeMode="cover"
        />
        <LinearGradient colors={['transparent', 'rgba(0,0,0,0.7)']} style={styles.gradient}>
          <View style={styles.durationBadge}>
            <Ionicons name="time-outline" size={14} color={Colors.white} />
            <Text style={styles.durationText}>{workout.duration_minutes} min</Text>
          </View>
          {workout.is_favorite && (
            <View style={styles.favoriteBadge}>
              <Ionicons name="heart" size={16} color={Colors.primary[500]} />
            </View>
          )}
          {workout.is_completed && (
            <View style={styles.completedBadge}>
              <Ionicons name="checkmark-circle" size={20} color={Colors.accent[500]} />
            </View>
          )}
        </LinearGradient>
      </View>
      
      <View style={styles.content}>
        <Text style={styles.title} numberOfLines={2}>{workout.title}</Text>
        <View style={styles.tags}>
          <View style={styles.tag}>
            <Text style={styles.tagText}>{WorkoutTypes[workout.type] || workout.type}</Text>
          </View>
          <View style={[styles.tag, styles.levelTag]}>
            <Text style={styles.tagText}>
              {workout.level === 'iniciante' ? 'Iniciante' : 
               workout.level === 'intermediario' ? 'Intermediário' : 'Avançado'}
            </Text>
          </View>
          {workout.calories_estimate && (
            <View style={styles.tag}>
              <Ionicons name="flame" size={12} color={Colors.primary[500]} />
              <Text style={styles.tagText}>{workout.calories_estimate} kcal</Text>
            </View>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );
};

import { TouchableOpacity } from 'react-native';

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.white,
    borderRadius: 16,
    marginBottom: 16,
    shadowColor: Colors.gray[900],
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  imageContainer: {
    position: 'relative',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    overflow: 'hidden',
  },
  image: {
    width: '100%',
    height: 180,
  },
  gradient: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    top: 0,
    justifyContent: 'flex-end',
    padding: 12,
  },
  durationBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    alignSelf: 'flex-start',
  },
  durationText: {
    color: Colors.white,
    fontSize: 12,
    marginLeft: 4,
    fontWeight: '500',
  },
  favoriteBadge: {
    position: 'absolute',
    top: 12,
    right: 12,
    backgroundColor: Colors.white,
    borderRadius: 20,
    padding: 4,
  },
  completedBadge: {
    position: 'absolute',
    top: 12,
    left: 12,
    backgroundColor: Colors.white,
    borderRadius: 20,
    padding: 4,
  },
  content: {
    padding: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: Colors.gray[900],
    marginBottom: 12,
  },
  tags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.gray[100],
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  levelTag: {
    backgroundColor: Colors.accent[100],
  },
  tagText: {
    fontSize: 12,
    color: Colors.gray[700],
    fontWeight: '500',
  },
});