import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Svg, Circle, G, Text as SvgText, Rect } from 'react-native-svg';
import { progressService } from '@/services/progressService';
import { useThemeColors, useThemedStyles } from '@/hooks/useThemedStyles';
import type { ThemeColors } from '@/theme';
import { shadow } from '@/utils/shadow';
import type { UserStats, WorkoutHistory } from '@/types';
import { Ionicons } from '@expo/vector-icons';

const { width } = Dimensions.get('window');
const CHART_W = width - 40;
const CHART_H = 110;
const DAYS_ABBR = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];

// ─── Types ────────────────────────────────────────────────────────────────────
interface BarItem {
  label: string;
  count: number;
  isToday: boolean;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
function buildWeeklyBars(history: WorkoutHistory): BarItem[] {
  const bars: BarItem[] = [];
  const today = new Date();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const key = d.toISOString().split('T')[0];
    bars.push({
      label: DAYS_ABBR[d.getDay()],
      count: history[key]?.length ?? 0,
      isToday: i === 0,
    });
  }
  return bars;
}

// ─── Bar Chart (pure SVG, no extra libs) ─────────────────────────────────────
const BarChart = ({ bars }: { bars: BarItem[] }) => {
  const colors = useThemeColors();
  const maxCount = Math.max(...bars.map(b => b.count), 1);
  const barW = (CHART_W - 16) / bars.length;
  const gap = barW * 0.3;
  const bW = barW - gap;
  const maxBarH = CHART_H - 28; // reserve space for labels at bottom

  return (
    <Svg width={CHART_W} height={CHART_H + 4}>
      {bars.map((bar, i) => {
        const barH = Math.max((bar.count / maxCount) * maxBarH, bar.count > 0 ? 4 : 2);
        const x = i * barW + gap / 2;
        const y = maxBarH - barH;
        const color = bar.isToday
          ? colors.primary[600]
          : bar.count > 0
          ? colors.primary[400]
          : colors.gray[200];

        return (
          <G key={bar.label + i}>
            {/* Bar */}
            <Rect
              x={x}
              y={y}
              width={bW}
              height={barH}
              rx={4}
              fill={color}
            />
            {/* Count label above bar */}
            {bar.count > 0 && (
              <SvgText
                x={x + bW / 2}
                y={y - 4}
                fontSize={11}
                fontWeight="700"
                fill={colors.gray[700]}
                textAnchor="middle"
              >
                {bar.count}
              </SvgText>
            )}
            {/* Day label below */}
            <SvgText
              x={x + bW / 2}
              y={CHART_H - 2}
              fontSize={11}
              fill={bar.isToday ? colors.primary[600] : colors.gray[500]}
              fontWeight={bar.isToday ? '700' : '400'}
              textAnchor="middle"
            >
              {bar.label}
            </SvgText>
          </G>
        );
      })}
    </Svg>
  );
};

// ─── Ring Chart ───────────────────────────────────────────────────────────────
const WeeklyRing = ({ done, goal }: { done: number; goal: number }) => {
  const colors = useThemeColors();
  const radius = 64;
  const circumference = 2 * Math.PI * radius;
  const pct = Math.min(done / goal, 1);
  const offset = circumference * (1 - pct);
  return (
    <Svg width={160} height={160}>
      <G rotation="-90" originX={80} originY={80}>
        <Circle cx={80} cy={80} r={radius} stroke={colors.gray[200]} strokeWidth={12} fill="none" />
        <Circle
          cx={80} cy={80} r={radius}
          stroke={done >= goal ? colors.green[500] : colors.primary[600]}
          strokeWidth={12}
          fill="none"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
        />
      </G>
      <SvgText x={80} y={74} fontSize={32} fontWeight="700" fill={colors.gray[900]} textAnchor="middle">
        {done}
      </SvgText>
      <SvgText x={80} y={92} fontSize={13} fill={colors.gray[500]} textAnchor="middle">
        de {goal}
      </SvgText>
    </Svg>
  );
};

// ─── Stat Card ────────────────────────────────────────────────────────────────
const StatCard = ({
  styles,
  icon,
  value,
  label,
  color,
}: {
  styles: ReturnType<typeof createStyles>;
  icon: any;
  value: string | number;
  label: string;
  color: string;
}) => (
  <View style={styles.statCard}>
    <View style={[styles.iconContainer, { backgroundColor: `${color}22` }]}>
      <Ionicons name={icon} size={26} color={color} />
    </View>
    <Text style={styles.statValue}>{value}</Text>
    <Text style={styles.statLabel}>{label}</Text>
  </View>
);

// ─── Screen ───────────────────────────────────────────────────────────────────
export const ProgressScreen = () => {
  const insets = useSafeAreaInsets();
  const styles = useThemedStyles(createStyles);
  const colors = useThemeColors();
  const [stats, setStats] = useState<UserStats | null>(null);
  const [bars, setBars] = useState<BarItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const WEEKLY_GOAL = 5;

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [statsData, historyData] = await Promise.all([
        progressService.getStats(),
        progressService.getHistory(7),
      ]);
      setStats(statsData);
      setBars(buildWeeklyBars(historyData));
    } catch (err) {
      console.error('Error loading progress:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  if (isLoading) {
    return (
      <View style={[styles.loadingContainer, { paddingTop: insets.top }]}>
        <ActivityIndicator size="large" color={colors.primary[500]} />
        <Text style={styles.loadingText}>Carregando progresso...</Text>
      </View>
    );
  }

  if (!stats) {
    return (
      <View style={[styles.loadingContainer, { paddingTop: insets.top }]}>
        <Ionicons name="alert-circle-outline" size={48} color={colors.gray[400]} />
        <Text style={styles.loadingText}>Não foi possível carregar</Text>
        <TouchableOpacity style={styles.retryBtn} onPress={loadData}>
          <Text style={styles.retryText}>Tentar novamente</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const streakMsg =
    stats.current_streak >= 30 ? 'Lendário! Continue assim!'
    : stats.current_streak >= 14 ? 'Incrível! Você é dedicado.'
    : stats.current_streak >= 7 ? 'Uma semana seguida! Ótimo ritmo.'
    : stats.current_streak >= 3 ? 'Ótimo progresso! Siga em frente.'
    : 'Cada treino conta. Continue firme!';

  return (
    <ScrollView
      style={[styles.container, { paddingTop: insets.top }]}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ paddingBottom: 24 }}
    >
      {/* ── Header ── */}
      <View style={styles.header}>
        <Text style={styles.title}>Seu Progresso</Text>
        <Text style={styles.subtitle}>
          {format(new Date(), "EEEE, d 'de' MMMM", { locale: ptBR })}
        </Text>
      </View>

      {/* ── Streak ── */}
      <View style={styles.streakCard}>
        <View style={styles.streakLeft}>
          <Ionicons name="flame" size={44} color={stats.current_streak > 0 ? colors.primary[500] : colors.gray[300]} />
          <View style={styles.streakInfo}>
            <Text style={styles.streakValue}>
              {stats.current_streak}
              <Text style={styles.streakUnit}> dias</Text>
            </Text>
            <Text style={styles.streakLabel}>em sequência</Text>
          </View>
        </View>
        <View style={styles.streakDivider} />
        <View style={styles.streakRight}>
          <Text style={styles.streakRecordValue}>{stats.longest_streak}</Text>
          <Text style={styles.streakRecordLabel}>Recorde</Text>
        </View>
      </View>

      {/* ── Weekly Bar Chart ── */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Treinos — últimos 7 dias</Text>
        {bars.length > 0
          ? <BarChart bars={bars} />
          : <ActivityIndicator color={colors.primary[500]} />
        }
      </View>

      {/* ── Weekly Goal Ring ── */}
      <View style={[styles.card, styles.ringCard]}>
        <View style={styles.ringLeft}>
          <Text style={styles.cardTitle}>Meta Semanal</Text>
          <Text style={styles.ringSubtitle}>
            {stats.workouts_this_week >= WEEKLY_GOAL
              ? 'Meta atingida!'
              : `Faltam ${WEEKLY_GOAL - stats.workouts_this_week} treino${WEEKLY_GOAL - stats.workouts_this_week > 1 ? 's' : ''}`}
          </Text>
          {stats.workouts_this_week >= WEEKLY_GOAL && (
            <View style={styles.goalBadge}>
              <Ionicons name="checkmark-circle" size={16} color={colors.green[600]} />
              <Text style={styles.goalBadgeText}>Parabéns!</Text>
            </View>
          )}
        </View>
        <WeeklyRing done={stats.workouts_this_week} goal={WEEKLY_GOAL} />
      </View>

      {/* ── Stats Grid ── */}
      <View style={styles.statsGrid}>
        <StatCard
          styles={styles}
          icon="barbell-outline"
          value={stats.total_workouts}
          label="Total de Treinos"
          color={colors.primary[500]}
        />
        <StatCard
          styles={styles}
          icon="calendar-outline"
          value={stats.workouts_this_month}
          label="Este Mês"
          color={colors.accent[500]}
        />
        <StatCard
          styles={styles}
          icon="time-outline"
          value={`${stats.total_hours}h`}
          label="Tempo Total"
          color={colors.green[500]}
        />
        <StatCard
          styles={styles}
          icon="flame-outline"
          value={stats.total_calories}
          label="Calorias"
          color={colors.orange[500]}
        />
      </View>

      {/* ── Motivação ── */}
      <View style={styles.motivationCard}>
        <Ionicons name="trophy" size={38} color={colors.primary[500]} />
        <View style={styles.motivationBody}>
          <Text style={styles.motivationTitle}>Continue assim!</Text>
          <Text style={styles.motivationText}>{streakMsg}</Text>
        </View>
      </View>
    </ScrollView>
  );
};

// ─── Styles ───────────────────────────────────────────────────────────────────
function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.gray[50],
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: colors.gray[50],
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },
  loadingText: {
    fontSize: 14,
    color: colors.gray[500],
  },
  retryBtn: {
    marginTop: 4,
    paddingHorizontal: 24,
    paddingVertical: 10,
    backgroundColor: colors.primary[600],
    borderRadius: 10,
  },
  retryText: {
    color: colors.white,
    fontWeight: '600',
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 16,
    backgroundColor: colors.white,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: colors.gray[900],
  },
  subtitle: {
    fontSize: 13,
    color: colors.gray[500],
    marginTop: 2,
    textTransform: 'capitalize',
  },
  streakCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: 20,
    margin: 20,
    marginBottom: 0,
    ...shadow({ opacity: 0.08, elevation: 3 }),
  },
  streakLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  streakInfo: {},
  streakValue: {
    fontSize: 34,
    fontWeight: '800',
    color: colors.gray[900],
    lineHeight: 40,
  },
  streakUnit: {
    fontSize: 16,
    fontWeight: '500',
    color: colors.gray[600],
  },
  streakLabel: {
    fontSize: 13,
    color: colors.gray[500],
  },
  streakDivider: {
    width: 1,
    height: 56,
    backgroundColor: colors.gray[200],
    marginHorizontal: 20,
  },
  streakRight: {
    alignItems: 'center',
  },
  streakRecordValue: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.gray[900],
  },
  streakRecordLabel: {
    fontSize: 12,
    color: colors.gray[500],
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: 20,
    margin: 20,
    marginBottom: 0,
    ...shadow({ opacity: 0.08, elevation: 3 }),
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.gray[900],
    marginBottom: 16,
  },
  ringCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  ringLeft: {
    flex: 1,
    gap: 6,
  },
  ringSubtitle: {
    fontSize: 14,
    color: colors.gray[600],
  },
  goalBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.green[50],
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    gap: 4,
    marginTop: 4,
  },
  goalBadgeText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.green[700],
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 20,
    gap: 12,
    marginTop: 20,
  },
  statCard: {
    width: (width - 52) / 2,
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: 18,
    alignItems: 'center',
    ...shadow({ opacity: 0.08, elevation: 3 }),
  },
  iconContainer: {
    width: 52,
    height: 52,
    borderRadius: 26,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  statValue: {
    fontSize: 22,
    fontWeight: '700',
    color: colors.gray[900],
    marginBottom: 2,
  },
  statLabel: {
    fontSize: 12,
    color: colors.gray[500],
    textAlign: 'center',
  },
  motivationCard: {
    flexDirection: 'row',
    backgroundColor: colors.primary[50],
    borderRadius: 16,
    padding: 20,
    marginHorizontal: 20,
    marginTop: 20,
    alignItems: 'center',
    gap: 16,
  },
  motivationBody: {
    flex: 1,
  },
  motivationTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.gray[900],
    marginBottom: 4,
  },
  motivationText: {
    fontSize: 13,
    color: colors.gray[600],
    lineHeight: 19,
  },
  });
}
