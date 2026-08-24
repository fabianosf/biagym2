import React from 'react';
import { TouchableOpacity, Text, ActivityIndicator, ViewStyle, TextStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors } from '@/constants';

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost';
  size?: 'small' | 'medium' | 'large';
  disabled?: boolean;
  loading?: boolean;
  style?: ViewStyle;
  textStyle?: TextStyle;
}

export const Button: React.FC<ButtonProps> = ({
  title,
  onPress,
  variant = 'primary',
  size = 'medium',
  disabled = false,
  loading = false,
  style,
  textStyle,
}) => {
  const getSizeStyles = () => {
    switch (size) {
      case 'small':
        return { paddingHorizontal: 16, paddingVertical: 8 };
      case 'large':
        return { paddingHorizontal: 32, paddingVertical: 16 };
      default:
        return { paddingHorizontal: 24, paddingVertical: 12 };
    }
  };

  const getVariantStyles = () => {
    const baseStyle = {
      borderRadius: 12,
      ...getSizeStyles(),
      justifyContent: 'center' as const,
      alignItems: 'center' as const,
    };

    const baseTextStyle = {
      fontWeight: '600' as const,
      fontSize: size === 'small' ? 14 : 16,
    };

    switch (variant) {
      case 'secondary':
        return {
          button: { ...baseStyle, backgroundColor: Colors.accent[500] },
          text: { ...baseTextStyle, color: Colors.white },
        };
      case 'outline':
        return {
          button: { ...baseStyle, backgroundColor: 'transparent', borderWidth: 2, borderColor: Colors.primary[600] },
          text: { ...baseTextStyle, color: Colors.primary[600] },
        };
      case 'ghost':
        return {
          button: { ...baseStyle, backgroundColor: 'transparent' },
          text: { ...baseTextStyle, color: Colors.primary[600] },
        };
      default:
        return {
          button: { ...baseStyle, backgroundColor: Colors.primary[600] },
          text: { ...baseTextStyle, color: Colors.white },
        };
    }
  };

  const variantStyles = getVariantStyles();

  if (variant === 'primary') {
    return (
      <TouchableOpacity
        onPress={onPress}
        disabled={disabled || loading}
        activeOpacity={0.8}
        style={[variantStyles.button, { opacity: disabled ? 0.5 : 1 }, style]}
      >
        {loading ? (
          <ActivityIndicator color={Colors.white} />
        ) : (
          <Text style={[variantStyles.text, textStyle]}>{title}</Text>
        )}
      </TouchableOpacity>
    );
  }

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.8}
      style={[variantStyles.button, { opacity: disabled ? 0.5 : 1 }, style]}
    >
      {loading ? (
        <ActivityIndicator color={variantStyles.text.color} />
      ) : (
        <Text style={[variantStyles.text, textStyle]}>{title}</Text>
      )}
    </TouchableOpacity>
  );
};