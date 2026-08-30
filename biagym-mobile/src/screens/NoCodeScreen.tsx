import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Screens } from '@/constants';
import { useThemedStyles } from '@/hooks/useThemedStyles';
import type { ThemeColors } from '@/theme';

export const NoCodeScreen = ({ navigation }: { navigation: { goBack: () => void; navigate: (name: string) => void } }) => {
  const insets = useSafeAreaInsets();
  const styles = useThemedStyles(createStyles);

  return (
    <ScrollView
      style={[styles.container, { paddingTop: insets.top + 16 }]}
      contentContainerStyle={styles.content}
    >
      <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
        <Ionicons name="arrow-back" size={22} color="#374151" />
        <Text style={styles.backText}>Voltar ao login</Text>
      </TouchableOpacity>

      <View style={styles.iconWrap}>
        <Ionicons name="key-outline" size={40} color="#E91E8C" />
      </View>

      <Text style={styles.title}>Não tenho código</Text>
      <Text style={styles.body}>
        O acesso ao BiaGym é liberado pelo seu treinador ou personal.
      </Text>
      <Text style={styles.body}>
        Peça a ele o e-mail cadastrado e o código de acesso. Depois de ativar sua conta, use esses dados na tela de login.
      </Text>
      <Text style={styles.hint}>
        Se você já recebeu o código e não consegue entrar, confira se digitou o e-mail e o código corretamente ou fale novamente com seu treinador.
      </Text>

      <TouchableOpacity
        style={styles.loginBtn}
        onPress={() => navigation.navigate(Screens.LOGIN)}
      >
        <Text style={styles.loginBtnText}>Ir para o login</Text>
      </TouchableOpacity>
    </ScrollView>
  );
};

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.gray[50],
    },
    content: {
      paddingHorizontal: 24,
      paddingBottom: 40,
    },
    backBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      marginBottom: 32,
    },
    backText: {
      fontSize: 15,
      color: colors.gray[600],
      fontWeight: '500',
    },
    iconWrap: {
      width: 72,
      height: 72,
      borderRadius: 20,
      backgroundColor: '#fce7f3',
      justifyContent: 'center',
      alignItems: 'center',
      marginBottom: 20,
    },
    title: {
      fontSize: 26,
      fontWeight: '700',
      color: colors.gray[900],
      marginBottom: 16,
    },
    body: {
      fontSize: 16,
      color: colors.gray[600],
      lineHeight: 24,
      marginBottom: 12,
    },
    hint: {
      fontSize: 14,
      color: colors.gray[500],
      lineHeight: 21,
      marginTop: 8,
      marginBottom: 28,
    },
    loginBtn: {
      backgroundColor: '#E91E8C',
      paddingVertical: 14,
      borderRadius: 12,
      alignItems: 'center',
    },
    loginBtnText: {
      color: '#fff',
      fontSize: 16,
      fontWeight: '700',
    },
  });
