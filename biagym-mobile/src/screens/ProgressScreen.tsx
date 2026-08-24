import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Dimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { progressService } from '@/services/progressService';
import { Colors } from '@/constants';
import type { UserStats } from '@/types';
import { Ionicons } from '@expo/vector-icons';
import { Svg, Circle, G, Text as SvgText } from 'react-native-svg';

const { width } = Dimensions.get('window');

export const ProgressScreen = () => {
  const insets = useSafeAreaInsets();
  const [stats, setStats] = useState<UserStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      const data = await progressService.getStats();
      setStats(data);
    } catch (error) {
      console.error('Error loading stats:', error);
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading || !stats) {
    return (
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <Text>Carregando...</Text>
      </View>
    );
  }

  const radius = 70;
  const circumference = 2 * Math.PI * radius;
  const weeklyGoal = 5; // 5 workouts per week
  const weeklyProgress = Math.min(stats.workouts_this_week / weeklyGoal, 1);
  const weeklyStrokeDashoffset = circumference * (1 - weeklyProgress);

  const StatCard = ({ icon, value, label, color }: any) => (
    <View style={styles.statCard}>
      <View style={[styles.iconContainer, { backgroundColor: `${color}15` }]}>
        <Ionicons name={icon} size={28} color={color} />
      </View>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );

  return (
    <ScrollView style={[styles.container, { paddingTop: insets.top }]} showsVerticalScrollIndicator={false}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Seu Progresso</Text>
        <Text style={styles.subtitle}>Acompanhe sua evolução</Text>
      </View>

      {/* Streak Card */}
      <View style={styles.streakCard}>
        <View style={styles.streakMain}>
          <Ionicons name="flame" size={48} color={Colors.primary[500]} />
          <View style={styles.streakInfo}>
            <Text style={styles.streakValue}>{stats.current_streak}</Text>
            <Text style={styles.streakLabel}>dias seguidos</Text>
          </View>
        </View>
        <View style={styles.streakDivider} />
        <View style={styles.streakSecondary}>
          <Text style={styles.streakSecondaryValue}>{stats.longest_streak}</Text>
          <Text style={styles.streakSecondaryLabel}>Recorde</Text>
        </View>
      </View>

      {/* Weekly Progress Circle */}
      <View style={styles.weeklyCard}>
        <Text style={styles.cardTitle}>Meta Semanal</Text>
        <View style={styles.circleContainer}>
          <Svg width={180} height={180}>
            <G rotation="-90" originX={90} originY={90}>
              {/* Background Circle */}
              <Circle
                cx={90}
                cy={90}
                r={radius}
                stroke={Colors.gray[200]}
                strokeWidth={12}
                fill="none"
              />
              {/* Progress Circle */}
              <Circle
                cx={90}
                cy={90}
                r={radius}
                stroke={Colors.primary[600]}
                strokeWidth={12}
                fill="none"
                strokeDasharray={circumference}
                strokeDashoffset={weeklyStrokeDashoffset}
                strokeLinecap="round"
              />
            </G>
            <SvgText
              x={90}
              y={85}
              fontSize={36}
              fontWeight="700"
              fill={Colors.gray[900]}
              textAnchor="middle"
            >
              {stats.workouts_this_week}
            </SvgText>
            <SvgText
              x={90}
              y={105}
              fontSize={14}
              fill={Colors.gray[500]}
              textAnchor="middle"
            >
              de {weeklyGoal}
            </SvgText>
          </Svg>
        </View>
        <Text style={styles.weeklyText}>
          {stats.workouts_this_week >= weeklyGoal 
            ? '🎉 Parabéns! Você atingiu sua meta!'
            : `${weeklyGoal - stats.workouts_this_week} treino${weeklyGoal - stats.workouts_this_week > 1 ? 's' : ''} restante${weeklyGoal - stats.workouts_this_week > 1 ? 's' : ''}`
          }
        </Text>
      </View>

      {/* Stats Grid */}
      <View style={styles.statsGrid}>
        <StatCard
          icon="barbell-outline"
          value={stats.total_workouts}
          label="Total de Treinos"
          color={Colors.primary[500]}
        />
        <StatCard
          icon="calendar-outline"
          value={stats.workouts_this_month}
          label="Este Mês"
          color={Colors.accent[500]}
        />
        <StatCard
          icon="time-outline"
          value={`${stats.total_hours}h`}
          label="Tempo Total"
          color={Colors.green[500]}
        />
        <StatCard
          icon="flame-outline"
          value={stats.total_calories}
          label="Calorias"
          color={Colors.orange[500]}
        />
      </View>

      {/* Motivational Message */}
      <View style={styles.motivationCard}>
        <Ionicons name="trophy" size={40} color={Colors.primary[500]} />
        <View style={styles.motivationContent}>
          <Text style={styles.motivationTitle}>Continue assim!</Text>
          <Text style={styles.motivationText}>
            {stats.current_streak >= 7 
              ? 'Você está incrível! Mantenha essa constância.'
              : stats.current_streak >= 3
              ? 'Ótimo progresso! Você está no caminho certo.'
              : 'Cada treino conta. Continue firme!'
            }
          </Text>
        </View>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.gray[50],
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
  streakCard: {
    flexDirection: 'row',
    backgroundColor: Colors.white,
    borderRadius: 16,
    padding: 20,
    margin: 20,
    alignItems: 'center',
    shadowColor: Colors.gray[900],
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  streakMain: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  streakInfo: {
    marginLeft: 12,
  },
  streakValue: {
    fontSize: 36,
    fontWeight: '700',
    color: Colors.gray[900],
  },
  streakLabel: {
    fontSize: 14,
    color: Colors.gray[500],
  },
  streakDivider: {
    width: 1,
    height: 60,
    backgroundColor: Colors.gray[200],
    marginHorizontal: 20,
  },
  streakSecondary: {
    alignItems: 'center',
  },
  streakSecondaryValue: {
    fontSize: 24,
    fontWeight: '700',
    color: Colors.gray[900],
  },
  streakSecondaryLabel: {
    fontSize: 12,
    color: Colors.gray[500],
  },
  weeklyCard: {
    backgroundColor: Colors.white,
    borderRadius: 16,
    padding: 20,
    marginHorizontal: 20,
    marginBottom: 20,
    alignItems: 'center',
    shadowColor: Colors.gray[900],
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.gray[900],
    marginBottom: 16,
  },
  circleContainer: {
    marginBottom: 16,
  },
  weeklyText: {
    fontSize: 14,
    color: Colors.gray[600],
    textAlign: 'center',
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  statCard: {
    width: (width - 60) / 2,
    backgroundColor: Colors.white,
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    marginBottom: 16,
    shadowColor: Colors.gray[900],
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  iconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  statValue: {
    fontSize: 24,
    fontWeight: '700',
    color: Colors.gray[900],
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: Colors.gray[500],
    textAlign: 'center',
  },
  motivationCard: {
    flexDirection: 'row',
    backgroundColor: Colors.primary[50],
    borderRadius: 16,
    padding: 20,
    marginHorizontal: 20,
    marginBottom: 20,
    alignItems: 'center',
  },
  motivationContent: {
    flex: 1,
    marginLeft: 16,
  },
  motivationTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.gray[900],
    marginBottom: 4,
  },
  motivationText: {
    fontSize: 14,
    color: Colors.gray[600],
    lineHeight: 20,
  },
});