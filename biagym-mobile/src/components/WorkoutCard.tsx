import React from 'react';
import { View, Text, Image, StyleSheet, TouchableOpacity } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import type { Workout } from '@/types';
import { Colors, WorkoutTypes } from '@/constants';

interface WorkoutCardProps {
  workout: Workout;
  onPress: () => void;
  onFavoriteToggle?: () => void;
}

export const WorkoutCard: React.FC<WorkoutCardProps> = ({ workout, onPress, onFavoriteToggle }) => {
  return (
    <TouchableOpacity onPress={onPress} style={styles.container} activeOpacity={0.85}>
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

          {/* Favorite / unfavorite button */}
          {onFavoriteToggle && (
            <TouchableOpacity
              style={styles.favBtnOverlay}
              onPress={(e) => { e.stopPropagation?.(); onFavoriteToggle(); }}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Ionicons
                name={workout.is_favorite ? 'heart' : 'heart-outline'}
                size={20}
                color={workout.is_favorite ? Colors.primary[500] : Colors.white}
              />
            </TouchableOpacity>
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
              {workout.level === 'iniciante' ? 'Iniciante'
                : workout.level === 'intermediario' ? 'Intermediário'
                : 'Avançado'}
            </Text>
          </View>
          {workout.calories_estimate ? (
            <View style={styles.tag}>
              <Ionicons name="flame" size={12} color={Colors.primary[500]} />
              <Text style={styles.tagText}> {workout.calories_estimate} kcal</Text>
            </View>
          ) : null}
        </View>
      </View>
    </TouchableOpacity>
  );
};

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
  favBtnOverlay: {
    position: 'absolute',
    top: 10,
    right: 10,
    backgroundColor: 'rgba(0,0,0,0.35)',
    borderRadius: 18,
    padding: 6,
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
    fontSize: 17,
    fontWeight: '600',
    color: Colors.gray[900],
    marginBottom: 10,
  },
  tags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.gray[100],
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 7,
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
