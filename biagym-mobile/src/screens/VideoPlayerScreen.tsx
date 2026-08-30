import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Video, ResizeMode, AVPlaybackStatus, AVPlaybackStatusSuccess } from 'expo-av';
import { LinearGradient } from 'expo-linear-gradient';
import { workoutService } from '@/services/workoutService';
import { Screens } from '@/constants';
import { resolveMediaUrl } from '@/utils/mediaUrl';
import { useThemeColors, useThemedStyles } from '@/hooks/useThemedStyles';
import type { ThemeColors } from '@/theme';
import { Ionicons } from '@expo/vector-icons';

const { width, height } = Dimensions.get('window');

export const VideoPlayerScreen = ({ route, navigation }: any) => {
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const styles = useThemedStyles(createStyles);
  const { workout } = route.params;
  const videoRef = useRef<Video>(null);

  // Playback state
  const [status, setStatus] = useState<AVPlaybackStatus | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [currentMillis, setCurrentMillis] = useState(0);
  const [durationMillis, setDurationMillis] = useState(0);
  const [isBuffering, setIsBuffering] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const videoUri = resolveMediaUrl(workout.video_url) || workout.video_url;

  // Completion tracking
  const [isCompleted, setIsCompleted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const startTimeRef = useRef<number>(Date.now());
  const controlsTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Cast to success status for easy access
  const loaded = status?.isLoaded ? (status as AVPlaybackStatusSuccess) : null;
  const progress = durationMillis > 0 ? currentMillis / durationMillis : 0;

  // ─── Auto-hide controls after 3s of play ────────────────────────────────────
  const resetControlsTimer = useCallback(() => {
    if (controlsTimerRef.current) clearTimeout(controlsTimerRef.current);
    setControlsVisible(true);
    if (isPlaying) {
      controlsTimerRef.current = setTimeout(() => setControlsVisible(false), 3000);
    }
  }, [isPlaying]);

  useEffect(() => {
    return () => {
      if (controlsTimerRef.current) clearTimeout(controlsTimerRef.current);
      videoRef.current?.unloadAsync();
    };
  }, []);

  // ─── Playback status updates ─────────────────────────────────────────────────
  const handlePlaybackStatusUpdate = (s: AVPlaybackStatus) => {
    setStatus(s);
    if (!s.isLoaded) {
      if ('error' in s && s.error) {
        setLoadError(`[${s.error}] Falha ao carregar o vídeo`);
      }
      return;
    }

    const ss = s as AVPlaybackStatusSuccess;
    setIsPlaying(ss.isPlaying);
    setCurrentMillis(ss.positionMillis);
    setIsBuffering(ss.isBuffering);
    if (ss.durationMillis) setDurationMillis(ss.durationMillis);

    if (ss.didJustFinish && !isCompleted) {
      handleFinish();
    }
  };

  // ─── Core actions ────────────────────────────────────────────────────────────
  const handlePlayPause = async () => {
    if (!videoRef.current) return;
    resetControlsTimer();
    const s = await videoRef.current.getStatusAsync();
    if (!s.isLoaded) return;
    if ((s as AVPlaybackStatusSuccess).isPlaying) {
      await videoRef.current.pauseAsync();
    } else {
      if (!startTimeRef.current) startTimeRef.current = Date.now();
      await videoRef.current.playAsync();
    }
  };

  const handleMuteToggle = async () => {
    if (!videoRef.current) return;
    await videoRef.current.setIsMutedAsync(!isMuted);
    setIsMuted(!isMuted);
    resetControlsTimer();
  };

  const handleSeek = async (posX: number, barWidth: number) => {
    if (!videoRef.current || durationMillis === 0) return;
    const pct = Math.max(0, Math.min(1, posX / barWidth));
    await videoRef.current.setPositionAsync(pct * durationMillis);
    resetControlsTimer();
  };

  const handleSkip = async (delta: number) => {
    if (!videoRef.current) return;
    const next = Math.max(0, Math.min(durationMillis, currentMillis + delta));
    await videoRef.current.setPositionAsync(next);
    resetControlsTimer();
  };

  // ─── Completion ──────────────────────────────────────────────────────────────
  const handleFinish = useCallback(async () => {
    if (isCompleted || isSubmitting) return;
    setIsCompleted(true);
    setIsSubmitting(true);

    const durationSeconds = Math.floor((Date.now() - startTimeRef.current) / 1000);

    try {
      await workoutService.completeWorkout(
        workout.id,
        durationSeconds,
        workout.calories_estimate,
      );
    } catch (err) {
      console.error('Error completing workout:', err);
    } finally {
      setIsSubmitting(false);
    }

    navigation.replace(Screens.WORKOUT_COMPLETE, {
      workout,
      durationSeconds,
      calories: workout.calories_estimate ?? 0,
    });
  }, [isCompleted, isSubmitting, workout, navigation]);

  const handleManualComplete = () => {
    Alert.alert(
      'Concluir Treino',
      'Deseja marcar este treino como concluído agora?',
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Concluir', onPress: handleFinish },
      ],
    );
  };

  // ─── Helpers ─────────────────────────────────────────────────────────────────
  const formatTime = (millis: number) => {
    const s = Math.floor(millis / 1000);
    const m = Math.floor(s / 60);
    return `${m}:${(s % 60).toString().padStart(2, '0')}`;
  };

  // ─── Render ──────────────────────────────────────────────────────────────────
  if (!videoUri) {
    return (
      <View style={[styles.container, styles.centered]}>
        <Text style={styles.errorTitle}>Vídeo indisponível</Text>
        <Text style={styles.errorText}>Este treino não possui URL de vídeo.</Text>
        <TouchableOpacity style={styles.errorBtn} onPress={() => navigation.goBack()}>
          <Text style={styles.errorBtnText}>Voltar</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (loadError) {
    return (
      <View style={[styles.container, styles.centered, { padding: 24 }]}>
        <Ionicons name="alert-circle-outline" size={48} color="#f87171" />
        <Text style={styles.errorTitle}>Não foi possível reproduzir</Text>
        <Text style={styles.errorText}>{loadError}</Text>
        <Text style={styles.errorUrl} numberOfLines={3}>{videoUri}</Text>
        <TouchableOpacity style={styles.errorBtn} onPress={() => navigation.goBack()}>
          <Text style={styles.errorBtnText}>Voltar</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Video */}
      <TouchableOpacity
        activeOpacity={1}
        style={styles.videoWrapper}
        onPress={() => {
          setControlsVisible(v => !v);
          resetControlsTimer();
        }}
      >
        <Video
          ref={videoRef}
          source={{ uri: videoUri }}
          style={styles.video}
          useNativeControls={false}
          resizeMode={ResizeMode.CONTAIN}
          shouldPlay={false}
          isMuted={isMuted}
          onPlaybackStatusUpdate={handlePlaybackStatusUpdate}
          onError={(message) => setLoadError(`[erro] ${message}`)}
        />

        {/* Buffering spinner */}
        {isBuffering && (
          <View style={styles.bufferingOverlay}>
            <ActivityIndicator size="large" color="#fff" />
          </View>
        )}

        {/* Controls overlay */}
        {controlsVisible && (
          <LinearGradient
            colors={['rgba(0,0,0,0.55)', 'transparent', 'transparent', 'rgba(0,0,0,0.75)']}
            style={styles.controlsOverlay}
          >
            {/* Top bar */}
            <View style={[styles.topBar, { paddingTop: insets.top + 8 }]}>
              <TouchableOpacity style={styles.iconBtn} onPress={() => navigation.goBack()}>
                <Ionicons name="arrow-back" size={26} color="#fff" />
              </TouchableOpacity>

              <Text style={styles.workoutTitle} numberOfLines={1}>{workout.title}</Text>

              <TouchableOpacity style={styles.iconBtn} onPress={handleMuteToggle}>
                <Ionicons
                  name={isMuted ? 'volume-mute' : 'volume-high'}
                  size={24}
                  color="#fff"
                />
              </TouchableOpacity>
            </View>

            {/* Centre play/pause + skip */}
            <View style={styles.centreControls}>
              <TouchableOpacity style={styles.skipBtn} onPress={() => handleSkip(-10000)}>
                <Ionicons name="play-back" size={30} color="#fff" />
                <Text style={styles.skipLabel}>10s</Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.playBtn} onPress={handlePlayPause}>
                <Ionicons
                  name={isPlaying ? 'pause' : 'play'}
                  size={40}
                  color={colors.primary[600]}
                />
              </TouchableOpacity>

              <TouchableOpacity style={styles.skipBtn} onPress={() => handleSkip(10000)}>
                <Ionicons name="play-forward" size={30} color="#fff" />
                <Text style={styles.skipLabel}>10s</Text>
              </TouchableOpacity>
            </View>

            {/* Bottom: progress bar + times + complete button */}
            <View style={styles.bottomBar}>
              {/* Progress bar */}
              <View
                style={styles.progressBarHit}
                onStartShouldSetResponder={() => true}
                onResponderGrant={e => handleSeek(e.nativeEvent.locationX, width - 32)}
              >
                <View style={styles.progressTrack}>
                  <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
                </View>
                <View style={styles.timeRow}>
                  <Text style={styles.timeText}>{formatTime(currentMillis)}</Text>
                  <Text style={styles.timeText}>{formatTime(durationMillis)}</Text>
                </View>
              </View>

              {/* Concluir Treino */}
              <TouchableOpacity
                style={styles.completeBtn}
                onPress={handleManualComplete}
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <>
                    <Ionicons name="checkmark-circle" size={18} color="#fff" />
                    <Text style={styles.completeBtnText}>Concluir Treino</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          </LinearGradient>
        )}
      </TouchableOpacity>

      {/* Instructions below video */}
      <View style={styles.infoPanel}>
        <Text style={styles.infoTitle}>Instruções</Text>
        <Text style={styles.infoText}>
          {workout.instructions || 'Siga o vídeo para realizar o treino corretamente.'}
        </Text>

        {workout.equipment?.length > 0 && (
          <>
            <Text style={[styles.infoTitle, { marginTop: 16 }]}>Equipamentos</Text>
            <View style={styles.equipRow}>
              {workout.equipment.map((item: string, i: number) => (
                <View key={i} style={styles.equipTag}>
                  <Text style={styles.equipTagText}>{item}</Text>
                </View>
              ))}
            </View>
          </>
        )}
      </View>
    </View>
  );
};

// ─── Styles ───────────────────────────────────────────────────────────────────
const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  centered: {
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.gray[900],
  },
  errorTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
  },
  errorText: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
  errorUrl: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 11,
    textAlign: 'center',
  },
  errorBtn: {
    marginTop: 8,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: colors.primary[600],
  },
  errorBtnText: {
    color: '#fff',
    fontWeight: '600',
  },
  videoWrapper: {
    width,
    height: height * 0.52,
    backgroundColor: colors.gray[900],
  },
  video: {
    width: '100%',
    height: '100%',
  },
  bufferingOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.3)',
  },
  controlsOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'space-between',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingBottom: 8,
  },
  iconBtn: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  workoutTitle: {
    flex: 1,
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
    marginHorizontal: 8,
  },
  centreControls: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 28,
  },
  skipBtn: {
    alignItems: 'center',
    gap: 2,
  },
  skipLabel: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '600',
  },
  playBtn: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.white,
    justifyContent: 'center',
    alignItems: 'center',
  },
  bottomBar: {
    paddingHorizontal: 16,
    paddingBottom: 12,
    gap: 10,
  },
  progressBarHit: {
    paddingVertical: 8,
  },
  progressTrack: {
    height: 4,
    backgroundColor: 'rgba(255,255,255,0.3)',
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.primary[500],
    borderRadius: 2,
  },
  timeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  timeText: {
    color: 'rgba(255,255,255,0.75)',
    fontSize: 12,
    fontWeight: '500',
  },
  completeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary[600],
    paddingVertical: 10,
    borderRadius: 10,
    gap: 8,
  },
  completeBtnText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '700',
  },
  infoPanel: {
    flex: 1,
    backgroundColor: colors.gray[50],
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: colors.gray[200],
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.gray[900],
    marginBottom: 8,
  },
  infoText: {
    fontSize: 14,
    color: colors.gray[600],
    lineHeight: 21,
  },
  equipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  equipTag: {
    backgroundColor: colors.gray[100],
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  equipTagText: {
    fontSize: 13,
    color: colors.gray[700],
  },
});
