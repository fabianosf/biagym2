import { useWindowDimensions } from 'react-native';

export function useResponsive() {
  const { width, height } = useWindowDimensions();
  const isSmall = width < 380;
  const isTablet = width >= 768;

  const contentPadding = isSmall ? 16 : 20;
  const maxContentWidth = Math.min(width - contentPadding * 2, 480);
  const programCardWidth = Math.min(Math.max(width * 0.44, 150), 220);
  const programCardHeight = Math.round(programCardWidth * 1.35);
  const heroHeight = Math.min(Math.max(height * 0.26, 160), 240);
  const greetingSize = isSmall ? 20 : 24;

  return {
    width,
    height,
    isSmall,
    isTablet,
    contentPadding,
    maxContentWidth,
    programCardWidth,
    programCardHeight,
    heroHeight,
    greetingSize,
  };
}
