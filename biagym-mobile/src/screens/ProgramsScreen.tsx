import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { programService } from '@/services/programService';
import { Images, Screens } from '@/constants';
import { useThemeColors, useThemedStyles } from '@/hooks/useThemedStyles';
import { useResponsive } from '@/hooks/useResponsive';
import { t } from '@/i18n';
import type { ThemeColors } from '@/theme';
import { shadow } from '@/utils/shadow';
import type { Program } from '@/types';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { AppImage } from '@/components/AppImage';

export const ProgramsScreen = ({ navigation }: any) => {
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const styles = useThemedStyles(createStyles);
  const layout = useResponsive();
  const [programs, setPrograms] = useState<Program[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadPrograms = useCallback(async (refresh = false) => {
    if (refresh) setRefreshing(true);
    else setIsLoading(true);
    try {
      const data = await programService.getPrograms();
      setPrograms(data);
    } catch (error) {
      console.error('Error loading programs:', error);
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadPrograms();
    }, [loadPrograms]),
  );

  if (isLoading && !refreshing) {
    return (
      <View style={[styles.container, styles.centered, { paddingTop: insets.top }]}>
        <ActivityIndicator size="large" color={colors.primary[600]} />
        <Text style={styles.loadingText}>{t('programs.loading')}</Text>
      </View>
    );
  }

  const subtitle =
    programs.length === 1 ? t('programs.countOne') : t('programs.count', { count: programs.length });

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadPrograms(true)}
            tintColor={colors.primary[600]}
            colors={[colors.primary[600]]}
          />
        }
      >
        <View style={[styles.header, { paddingHorizontal: layout.contentPadding }]}>
          <Text style={styles.title}>{t('programs.title')}</Text>
          <Text style={styles.subtitle}>{subtitle}</Text>
        </View>

        {programs.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="barbell-outline" size={80} color={colors.gray[300]} />
            <Text style={styles.emptyTitle}>{t('programs.emptyTitle')}</Text>
            <Text style={styles.emptyText}>{t('programs.emptyText')}</Text>
          </View>
        ) : (
          <View style={[styles.programsGrid, { paddingHorizontal: layout.contentPadding }]}>
            {programs.map((program) => (
              <TouchableOpacity
                key={program.id}
                style={styles.programCard}
                onPress={() => navigation.navigate(Screens.PROGRAM_DETAIL, { id: program.id })}
                activeOpacity={0.9}
              >
                <View style={styles.imageContainer}>
                  <AppImage
                    source={program.cover_image ? { uri: program.cover_image } : Images.placeholder}
                    style={styles.programImage}
                    resizeMode="cover"
                  />
                  <LinearGradient colors={['transparent', 'rgba(0,0,0,0.8)']} style={styles.imageGradient}>
                    <View style={styles.durationBadge}>
                      <Ionicons name="calendar-outline" size={14} color="#fff" />
                      <Text style={styles.badgeText}>{program.duration_weeks} semanas</Text>
                    </View>
                    <View style={styles.levelBadge}>
                      <Text style={styles.levelBadgeText}>
                        {program.level === 'iniciante' ? 'Iniciante' :
                         program.level === 'intermediario' ? 'Intermediário' : 'Avançado'}
                      </Text>
                    </View>
                    {program.progress_percentage !== undefined && program.progress_percentage > 0 && (
                      <View style={styles.progressOverlay}>
                        <Text style={styles.progressPercentage}>{program.progress_percentage}%</Text>
                        <Text style={styles.progressLabel}>completo</Text>
                      </View>
                    )}
                  </LinearGradient>
                </View>

                <View style={styles.programContent}>
                  <Text style={styles.programTitle} numberOfLines={2}>{program.title}</Text>
                  <View style={styles.programMeta}>
                    <Ionicons name="fitness" size={16} color={colors.gray[500]} />
                    <Text style={styles.metaText}>
                      {program.total_workouts} {program.total_workouts === 1 ? 'treino' : 'treinos'}
                    </Text>
                  </View>
                  {program.description ? (
                    <Text style={styles.programDescription} numberOfLines={2}>
                      {program.description}
                    </Text>
                  ) : null}
                </View>

                <View style={styles.arrowButton}>
                  <Ionicons name="chevron-forward" size={24} color={colors.primary[600]} />
                </View>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </ScrollView>
    </View>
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
    scrollView: {
      flex: 1,
    },
    header: {
      paddingBottom: 20,
      paddingTop: 8,
      backgroundColor: colors.white,
    },
    title: {
      fontSize: 28,
      fontWeight: '700',
      color: colors.gray[900],
    },
    subtitle: {
      fontSize: 14,
      color: colors.gray[500],
      marginTop: 4,
    },
    loadingText: {
      fontSize: 14,
      color: colors.gray[500],
    },
    emptyState: {
      alignItems: 'center',
      paddingHorizontal: 40,
      marginTop: 60,
      marginBottom: 40,
    },
    emptyTitle: {
      fontSize: 22,
      fontWeight: '700',
      color: colors.gray[700],
      marginTop: 20,
      marginBottom: 8,
    },
    emptyText: {
      fontSize: 16,
      color: colors.gray[500],
      textAlign: 'center',
      lineHeight: 24,
    },
    programsGrid: {
      paddingTop: 20,
      paddingBottom: 32,
      gap: 16,
    },
    programCard: {
      backgroundColor: colors.white,
      borderRadius: 16,
      overflow: 'hidden',
      borderWidth: 1,
      borderColor: colors.gray[200],
      ...shadow({ opacity: 0.1, elevation: 3 }),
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
      color: '#fff',
      fontSize: 12,
      marginLeft: 4,
      fontWeight: '500',
    },
    levelBadge: {
      alignSelf: 'flex-end',
      backgroundColor: colors.primary[600],
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 8,
    },
    levelBadgeText: {
      color: '#fff',
      fontSize: 12,
      fontWeight: '600',
      textTransform: 'uppercase',
    },
    progressOverlay: {
      position: 'absolute',
      bottom: 12,
      right: 12,
      backgroundColor: colors.accent[500],
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 8,
    },
    progressPercentage: {
      color: '#fff',
      fontSize: 16,
      fontWeight: '700',
      textAlign: 'center',
    },
    progressLabel: {
      color: '#fff',
      fontSize: 10,
      textAlign: 'center',
    },
    programContent: {
      padding: 16,
    },
    programTitle: {
      fontSize: 20,
      fontWeight: '700',
      color: colors.gray[900],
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
      color: colors.gray[500],
    },
    programDescription: {
      fontSize: 14,
      color: colors.gray[600],
      lineHeight: 20,
    },
    arrowButton: {
      padding: 12,
      alignSelf: 'flex-end',
    },
  });
}
