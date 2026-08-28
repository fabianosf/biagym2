import React from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { useThemeColors } from '@/hooks/useThemedStyles';

export const AuthLoadingScreen = () => {
  const colors = useThemeColors();

  return (
    <View style={[styles.container, { backgroundColor: colors.gray[50] }]}>
      <ActivityIndicator size="large" color={colors.primary[600]} />
      <Text style={[styles.text, { color: colors.gray[500] }]}>Carregando...</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },
  text: {
    fontSize: 14,
  },
});
