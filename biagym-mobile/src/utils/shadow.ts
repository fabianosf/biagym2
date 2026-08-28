import { Platform, ViewStyle } from 'react-native';

interface ShadowOptions {
  color?: string;
  offsetY?: number;
  opacity?: number;
  radius?: number;
  elevation?: number;
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const normalized = hex.replace('#', '');
  if (normalized.length === 3) {
    const r = parseInt(normalized[0] + normalized[0], 16);
    const g = parseInt(normalized[1] + normalized[1], 16);
    const b = parseInt(normalized[2] + normalized[2], 16);
    return { r, g, b };
  }
  if (normalized.length >= 6) {
    return {
      r: parseInt(normalized.slice(0, 2), 16),
      g: parseInt(normalized.slice(2, 4), 16),
      b: parseInt(normalized.slice(4, 6), 16),
    };
  }
  return { r: 17, g: 24, b: 39 };
}

/** Cross-platform shadow styles (boxShadow on web, shadow* on native). */
export function shadow(options: ShadowOptions = {}): ViewStyle {
  const {
    color = '#111827',
    offsetY = 2,
    opacity = 0.1,
    radius = 8,
    elevation = 3,
  } = options;

  const isWeb = Platform.OS === 'web' || typeof document !== 'undefined';

  if (isWeb) {
    const { r, g, b } = hexToRgb(color);
    return {
      boxShadow: `0px ${offsetY}px ${radius}px rgba(${r}, ${g}, ${b}, ${opacity})`,
    };
  }

  return {
    shadowColor: color,
    shadowOffset: { width: 0, height: offsetY },
    shadowOpacity: opacity,
    shadowRadius: radius,
    elevation,
  };
}
