import React, { useState } from 'react';
import { View, StyleSheet, Text, type StyleProp, type ViewStyle } from 'react-native';
import { Video, ResizeMode } from 'expo-av';
import { Ionicons } from '@expo/vector-icons';
import { AppImage } from '@/components/AppImage';
import { useThemeColors } from '@/hooks/useThemedStyles';
import { getWorkoutPreviewSource } from '@/utils/mediaUrl';

interface WorkoutMediaPreviewProps {
  workout: {
    thumbnail_url?: string | null;
    program_cover?: string | null;
    video_url?: string | null;
  };
  style?: StyleProp<ViewStyle>;
  resizeMode?: 'cover' | 'contain';
}

export function WorkoutMediaPreview({
  workout,
  style,
  resizeMode = 'cover',
}: WorkoutMediaPreviewProps) {
  const colors = useThemeColors();
  const [videoFailed, setVideoFailed] = useState(false);
  const [videoError, setVideoError] = useState<string | null>(null);
  const preview = getWorkoutPreviewSource(workout);
  const mode = resizeMode === 'cover' ? ResizeMode.COVER : ResizeMode.CONTAIN;

  if (!preview) {
    return (
      <View style={[styles.placeholder, { backgroundColor: colors.gray[200] }, style]}>
        <Ionicons name="barbell-outline" size={48} color={colors.gray[400]} />
      </View>
    );
  }

  if (preview.type === 'image') {
    return (
      <AppImage
        source={{ uri: preview.uri }}
        style={style}
        resizeMode={resizeMode}
      />
    );
  }

  if (videoFailed) {
    return (
      <View style={[styles.placeholder, { backgroundColor: colors.gray[200] }, style]}>
        <Ionicons name="videocam-outline" size={48} color={colors.gray[400]} />
        {videoError ? (
          <Text style={[styles.errorHint, { color: colors.gray[500] }]} numberOfLines={2}>
            {videoError}
          </Text>
        ) : null}
      </View>
    );
  }

  return (
    <View style={style as ViewStyle}>
      <Video
        source={{ uri: preview.uri }}
        style={StyleSheet.absoluteFill}
        resizeMode={mode}
        shouldPlay={false}
        isMuted
        isLooping={false}
        useNativeControls={false}
        onError={(message) => {
          setVideoFailed(true);
          setVideoError(`[erro] ${message}`);
        }}
      />
      <View style={styles.playOverlay} pointerEvents="none">
        <Ionicons name="play-circle" size={52} color="rgba(255,255,255,0.85)" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  placeholder: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  playOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.15)',
  },
  errorHint: {
    fontSize: 11,
    marginTop: 8,
    paddingHorizontal: 12,
    textAlign: 'center',
  },
});
