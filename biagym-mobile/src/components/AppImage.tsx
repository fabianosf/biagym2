import React from 'react';
import { Image, type ImageProps, type ImageStyle, type StyleProp } from 'react-native';

type AppImageProps = Omit<ImageProps, 'resizeMode' | 'style'> & {
  resizeMode?: ImageProps['resizeMode'];
  style?: StyleProp<ImageStyle>;
};

/** Image wrapper — keeps resizeMode as a prop (required by react-native-web). */
export function AppImage({ resizeMode = 'cover', style, ...props }: AppImageProps) {
  return <Image {...props} resizeMode={resizeMode} style={style} />;
}
