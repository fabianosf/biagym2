import React from 'react';
import { TextInput, View, Text, TextInputProps } from 'react-native';
import { Colors } from '@/constants';

interface InputProps extends TextInputProps {
  label?: string;
  error?: string;
  containerStyle?: any;
}

export const Input: React.FC<InputProps> = ({
  label,
  error,
  containerStyle,
  ...props
}) => {
  return (
    <View style={containerStyle}>
      {label && (
        <Text style={{ marginBottom: 8, color: Colors.gray[700], fontWeight: '500' }}>
          {label}
        </Text>
      )}
      <TextInput
        style={{
          borderWidth: 1,
          borderColor: error ? Colors.primary[500] : Colors.gray[300],
          borderRadius: 12,
          paddingHorizontal: 16,
          paddingVertical: 14,
          fontSize: 16,
          color: Colors.gray[900],
          backgroundColor: Colors.white,
        }}
        placeholderTextColor={Colors.gray[400]}
        {...props}
      />
      {error && (
        <Text style={{ marginTop: 4, color: Colors.primary[500], fontSize: 12 }}>
          {error}
        </Text>
      )}
    </View>
  );
};