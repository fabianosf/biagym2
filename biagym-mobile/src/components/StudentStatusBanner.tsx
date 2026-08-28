import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useThemeColors } from '@/hooks/useThemedStyles';
import { t } from '@/i18n';
import type { User } from '@/types';

export function StudentStatusBanner({ status }: { status: User['status'] }) {
  const colors = useThemeColors();

  if (status === 'active') return null;

  const isPending = status === 'pending';
  const bg = isPending ? colors.orange[50] : colors.red[50];
  const border = isPending ? colors.orange[200] : colors.red[200];
  const iconColor = isPending ? colors.orange[600] : colors.red[600];
  const title = isPending ? t('home.pendingTitle') : t('home.blockedTitle');
  const message = isPending ? t('home.pendingMessage') : t('home.blockedMessage');

  return (
    <View style={[styles.banner, { backgroundColor: bg, borderColor: border }]}>
      <Ionicons
        name={isPending ? 'time-outline' : 'lock-closed-outline'}
        size={22}
        color={iconColor}
      />
      <View style={styles.textWrap}>
        <Text style={[styles.title, { color: colors.gray[900] }]}>{title}</Text>
        <Text style={[styles.message, { color: colors.gray[600] }]}>{message}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 16,
  },
  textWrap: {
    flex: 1,
  },
  title: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 4,
  },
  message: {
    fontSize: 13,
    lineHeight: 18,
  },
});
