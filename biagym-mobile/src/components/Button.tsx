import React, { useMemo } from 'react'
import { TouchableOpacity, Text, ActivityIndicator, ViewStyle, TextStyle } from 'react-native'
import { useThemeColors } from '@/hooks/useThemedStyles'
import type { ThemeColors } from '@/theme'

interface ButtonProps {
  title: string
  onPress: () => void
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost'
  size?: 'small' | 'medium' | 'large'
  disabled?: boolean
  loading?: boolean
  style?: ViewStyle
  textStyle?: TextStyle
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
  const colors = useThemeColors()

  const variantStyles = useMemo(() => {
    const baseStyle = {
      borderRadius: 12,
      paddingHorizontal: size === 'small' ? 16 : size === 'large' ? 32 : 24,
      paddingVertical: size === 'small' ? 8 : size === 'large' ? 16 : 12,
      justifyContent: 'center' as const,
      alignItems: 'center' as const,
    }

    const baseTextStyle = {
      fontWeight: '600' as const,
      fontSize: size === 'small' ? 14 : 16,
    }

    switch (variant) {
      case 'secondary':
        return {
          button: { ...baseStyle, backgroundColor: colors.accent[500] },
          text: { ...baseTextStyle, color: colors.black },
        }
      case 'outline':
        return {
          button: {
            ...baseStyle,
            backgroundColor: 'transparent',
            borderWidth: 2,
            borderColor: colors.primary[600],
          },
          text: { ...baseTextStyle, color: colors.primary[600] },
        }
      case 'ghost':
        return {
          button: { ...baseStyle, backgroundColor: 'transparent' },
          text: { ...baseTextStyle, color: colors.primary[600] },
        }
      default:
        return {
          button: { ...baseStyle, backgroundColor: colors.primary[600] },
          text: { ...baseTextStyle, color: '#ffffff' },
        }
    }
  }, [colors, size, variant])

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
  )
}
