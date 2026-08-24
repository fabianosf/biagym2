import React, { useState, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image, Dimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Video, ResizeMode, AVPlaybackStatus } from 'expo-av';
import { LinearGradient } from 'expo-linear-gradient';
import { workoutService } from '@/services/workoutService';
import { Colors, Screens } from '@/constants';
import type { Workout } from '@/types';
import { Ionicons } from '@expo/vector-icons';

const { width, height } = Dimensions.get('window');

export const VideoPlayerScreen = ({ route, navigation }: any) => {
  const insets = useSafeAreaInsets();
  const { workout } = route.params;
  const video = useRef<Video>(null);
  
  const [status, setStatus] = useState<AVPlaybackStatus>({});
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isCompleted, setIsCompleted] = useState(false);

  useEffect(() => {
    return () => {
      if (video.current) {
        video.current.unloadAsync();
      }
    };
  }, []);

  const handlePlaybackStatusUpdate = (status: AVPlaybackStatus) => {
    if (status.isLoaded) {
      setIsPlaying(status.isPlaying);
      setCurrentTime(status.positionMillis);
      setDuration(status.durationMillis || 0);

      // Check if video ended
      if (status.didJustFinish && !isCompleted) {
        setIsCompleted(true);
        handleComplete();
      }
    }
    setStatus(status);
  };

  const handlePlayPause = async () => {
    if (video.current) {
      const currentStatus = await video.current.getStatusAsync();
      if (currentStatus.isLoaded) {
        if (currentStatus.isPlaying) {
          await video.current.pauseAsync();
        } else {
          await video.current.playAsync();
        }
      }
    }
  };

  const handleMuteToggle = async () => {
    if (video.current) {
      await video.current.setIsMutedAsync(!isMuted);
      setIsMuted(!isMuted);
    }
  };

  const handleSeek = async (position: number) => {
    if (video.current) {
      await video.current.setPositionAsync(position);
    }
  };

  const handleComplete = async () => {
    // Auto-complete workout after video ends
    try {
      await workoutService.completeWorkout(
        workout.id,
        Math.floor(currentTime / 1000),
        workout.calories_estimate
      );
    } catch (error) {
      console.error('Error completing workout:', error);
    }
  };

  const formatTime = (millis: number) => {
    const totalSeconds = Math.floor(millis / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  const progress = duration > 0 ? currentTime / duration : 0;

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Video Container */}
      <View style={styles.videoContainer}>
        <Video
          ref={video}
          source={{ uri: workout.video_url }}
          style={styles.video}
          useNativeControls={false}
          resizeMode={ResizeMode.CONTAIN}
          shouldPlay={isPlaying}
          isMuted={isMuted}
          onPlaybackStatusUpdate={handlePlaybackStatusUpdate}
        />

        {/* Controls Overlay */}
        <LinearGradient colors={['transparent', 'rgba(0,0,0,0.8)']} style={styles.controlsOverlay}>
          {/* Top Bar */}
          <View style={styles.topBar}>
            <TouchableOpacity style={styles.topButton} onPress={() => navigation.goBack()}>
              <Ionicons name="arrow-back" size={28} color={Colors.white} />
            </TouchableOpacity>
            <View style={styles.titleContainer}>
              <Text style={styles.workoutTitle}>{workout.title}</Text>
            </View>
            <TouchableOpacity style={styles.topButton} onPress={handleMuteToggle}>
              <Ionicons 
                name={isMuted ? 'volume-mute' : 'volume-high'} 
                size={28} 
                color={Colors.white} 
              />
            </TouchableOpacity>
          </View>

          {/* Progress Bar */}
          <TouchableOpacity 
            style={styles.progressBarContainer}
            activeOpacity={1}
            onPress={(e) => {
              const position = e.nativeEvent.locationX;
              const percentage = position / width;
              handleSeek(duration * percentage);
            }}
          >
            <View style={styles.progressBar}>
              <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
            </View>
            <View style={styles.timeLabels}>
              <Text style={styles.timeText}>{formatTime(currentTime)}</Text>
              <Text style={styles.timeText}>{formatTime(duration)}</Text>
            </View>
          </TouchableOpacity>

          {/* Bottom Controls */}
          <View style={styles.bottomControls}>
            <TouchableOpacity 
              style={styles.controlButton}
              onPress={() => {
                const newPosition = Math.max(0, currentTime - 10000);
                handleSeek(newPosition);
              }}
            >
              <Ionicons name="play-back" size={32} color={Colors.white} />
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.playButton}
              onPress={handlePlayPause}
            >
              <Ionicons 
                name={isPlaying ? 'pause' : 'play'} 
                size={48} 
                color={Colors.white} 
              />
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.controlButton}
              onPress={() => {
                const newPosition = Math.min(duration, currentTime + 10000);
                handleSeek(newPosition);
              }}
            >
              <Ionicons name="play-forward" size={32} color={Colors.white} />
            </TouchableOpacity>
          </View>
        </LinearGradient>

        {/* Start Button (initially) */}
        {!isPlaying && !isCompleted && (
          <TouchableOpacity 
            style={styles.playOverlay}
            onPress={handlePlayPause}
          >
            <View style={styles.playButtonLarge}>
              <Ionicons name="play" size={48} color={Colors.primary[600]} />
            </View>
          </TouchableOpacity>
        )}
      </View>

      {/* Workout Info Below */}
      <View style={styles.infoContainer}>
        <Text style={styles.sectionTitle}>Instruções</Text>
        {workout.instructions ? (
          <Text style={styles.instructions}>{workout.instructions}</Text>
        ) : (
          <Text style={styles.noInstructions}>Siga o vídeo para realizar o treino corretamente.</Text>
        )}

        {workout.equipment && workout.equipment.length > 0 && (
          <>
            <Text style={styles.sectionTitle}>Equipamentos</Text>
            <View style={styles.equipmentContainer}>
              {workout.equipment.map((item, index) => (
                <View key={index} style={styles.equipmentTag}>
                  <Text style={styles.equipmentText}>{item}</Text>
                </View>
              ))}
            </View>
          </>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.black,
  },
  videoContainer: {
    width: width,
    height: height * 0.5,
    backgroundColor: Colors.gray[900],
  },
  video: {
    width: '100%',
    height: '100%',
  },
  controlsOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    justifyContent: 'space-between',
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  topButton: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  titleContainer: {
    flex: 1,
    marginHorizontal: 12,
  },
  workoutTitle: {
    color: Colors.white,
    fontSize: 18,
    fontWeight: '600',
    textAlign: 'center',
  },
  playOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
  },
  playButtonLarge: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.white,
    justifyContent: 'center',
    alignItems: 'center',
  },
  progressBarContainer: {
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  progressBar: {
    height: 4,
    backgroundColor: 'rgba(255,255,255,0.3)',
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: Colors.primary[500],
  },
  timeLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  timeText: {
    color: Colors.white,
    fontSize: 12,
    fontWeight: '500',
  },
  bottomControls: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 32,
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  controlButton: {
    width: 48,
    height: 48,
    justifyContent: 'center',
    alignItems: 'center',
  },
  playButton: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: Colors.white,
    justifyContent: 'center',
    alignItems: 'center',
  },
  infoContainer: {
    flex: 1,
    backgroundColor: Colors.gray[50],
    padding: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.gray[900],
    marginBottom: 12,
    marginTop: 8,
  },
  instructions: {
    fontSize: 15,
    color: Colors.gray[600],
    lineHeight: 22,
  },
  noInstructions: {
    fontSize: 15,
    color: Colors.gray[500],
    fontStyle: 'italic',
  },
  equipmentContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  equipmentTag: {
    backgroundColor: Colors.gray[200],
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  equipmentText: {
    fontSize: 14,
    color: Colors.gray[700],
  },
});