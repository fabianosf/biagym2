import React, { useState } from 'react';
import { View, Text, StyleSheet, KeyboardAvoidingView, Platform, ScrollView, TouchableOpacity } from 'react-native';
import { AppImage } from '@/components/AppImage';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuthStore } from '@/store/authStore';
import { Input } from '@/components/Input';
import { Button } from '@/components/Button';
import { Screens, Images } from '@/constants';
import { useThemedStyles } from '@/hooks/useThemedStyles';
import { useResponsive } from '@/hooks/useResponsive';
import { getApiErrorMessage } from '@/utils/apiError';
import type { ThemeColors } from '@/theme';

export const LoginScreen = ({ navigation }: any) => {
  const insets = useSafeAreaInsets();
  const styles = useThemedStyles(createStyles);
  const layout = useResponsive();
  const login = useAuthStore(state => state.login);
  
  const [email, setEmail] = useState('');
  const [accessCode, setAccessCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = async () => {
    setError(null);
    setIsLoading(true);

    try {
      await login(email.trim().toLowerCase(), accessCode.trim().toUpperCase());
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, 'E-mail ou código de acesso inválidos.'));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { paddingTop: insets.top }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingHorizontal: layout.contentPadding, alignItems: 'center' },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={[styles.formWrap, { maxWidth: layout.maxContentWidth, width: '100%' }]}>
        <View style={styles.header}>
          <AppImage source={Images.logo} style={styles.logo} resizeMode="contain" />
          <Text style={styles.title}>Bem-vindo ao BiaGym</Text>
          <Text style={styles.subtitle}>Entre com o e-mail e código do seu treinador</Text>
        </View>

        {error ? (
          <View style={styles.errorBanner}>
            <Text style={styles.errorBannerText}>{error}</Text>
          </View>
        ) : null}

        <View style={styles.form}>
          <Input
            label="E-mail"
            placeholder="seu@email.com"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            containerStyle={styles.input}
          />

          <Input
            label="Código de Acesso"
            placeholder="ABC12345"
            value={accessCode}
            onChangeText={(v) => setAccessCode(v.toUpperCase())}
            autoCapitalize="characters"
            containerStyle={styles.input}
          />

          <Button
            title="Entrar"
            onPress={handleLogin}
            loading={isLoading}
            style={styles.button}
          />

          <TouchableOpacity
            style={styles.noCodeLink}
            onPress={() => navigation.navigate(Screens.NO_CODE)}
          >
            <Text style={styles.noCodeText}>Não tenho código</Text>
          </TouchableOpacity>
        </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.gray[50],
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 32,
  },
  formWrap: {
    width: '100%',
  },
  header: {
    alignItems: 'center',
    marginTop: 40,
    marginBottom: 32,
  },
  logo: {
    width: 120,
    height: 120,
    marginBottom: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: colors.gray[900],
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: colors.gray[500],
    textAlign: 'center',
  },
  errorBanner: {
    backgroundColor: '#fee2e2',
    borderRadius: 10,
    padding: 12,
    marginBottom: 16,
    width: '100%',
  },
  errorBannerText: {
    color: '#b91c1c',
    fontSize: 14,
    lineHeight: 20,
  },
  form: {
    width: '100%',
  },
  input: {
    marginBottom: 20,
  },
  button: {
    marginTop: 8,
  },
  noCodeLink: {
    alignItems: 'center',
    marginTop: 24,
    paddingVertical: 8,
  },
  noCodeText: {
    color: colors.primary[600],
    fontSize: 15,
    fontWeight: '600',
  },
  });
}
