import React from 'react'
import { TextInput, View, Text, TextInputProps } from 'react-native'
import { useThemeColors } from '@/hooks/useThemedStyles'

interface InputProps extends TextInputProps {
  label?: string
  error?: string
  containerStyle?: object
}

export const Input: React.FC<InputProps> = ({
  label,
  error,
  containerStyle,
  ...props
}) => {
  const colors = useThemeColors()

  return (
    <View style={containerStyle}>
      {label && (
        <Text style={{ marginBottom: 8, color: colors.gray[700], fontWeight: '500' }}>
          {label}
        </Text>
      )}
      <TextInput
        style={{
          borderWidth: 1,
          borderColor: error ? colors.primary[500] : colors.gray[300],
          borderRadius: 12,
          paddingHorizontal: 16,
          paddingVertical: 14,
          fontSize: 16,
          color: colors.gray[900],
          backgroundColor: colors.white,
        }}
        placeholderTextColor={colors.gray[400]}
        {...props}
      />
      {error && (
        <Text style={{ marginTop: 4, color: colors.primary[500], fontSize: 12 }}>
          {error}
        </Text>
      )}
    </View>
  )
}
