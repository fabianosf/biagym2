import React, { useState } from 'react';
import { View, Text, StyleSheet, KeyboardAvoidingView, Platform, ScrollView, Image } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuthStore } from '@/store/authStore';
import { Input } from '@/components/Input';
import { Button } from '@/components/Button';
import { Colors, Screens } from '@/constants';

export const LoginScreen = ({ navigation }: any) => {
  const insets = useSafeAreaInsets();
  const login = useAuthStore(state => state.login);
  
  const [email, setEmail] = useState('');
  const [accessCode, setAccessCode] = useState('');
  const [errors, setErrors] = useState<{ email?: string; access_code?: string; form?: string }>({});
  const [isLoading, setIsLoading] = useState(false);

  const pickError = (value: unknown): string | undefined => {
    if (!value) return undefined;
    if (typeof value === 'string') return value;
    if (Array.isArray(value)) return String(value[0]);
    return String(value);
  };

  const handleLogin = async () => {
    setErrors({});
    setIsLoading(true);

    const normalizedEmail = email.trim().toLowerCase();
    const normalizedCode = accessCode.trim().toUpperCase();

    if (!normalizedEmail || !normalizedCode) {
      setErrors({
        email: !normalizedEmail ? 'Informe o e-mail.' : undefined,
        access_code: !normalizedCode ? 'Informe o código de acesso.' : undefined,
      });
      setIsLoading(false);
      return;
    }

    try {
      await login(normalizedEmail, normalizedCode);
    } catch (error: any) {
      const data = error.response?.data;
      if (data) {
        setErrors({
          email: pickError(data.email),
          access_code: pickError(data.access_code),
          form:
            pickError(data.non_field_errors) ||
            pickError(data.detail) ||
            'Não foi possível entrar. Verifique e-mail e código.',
        });
      } else if (error.message?.includes('Network')) {
        setErrors({
          form: 'Sem conexão com o servidor. Confira se o backend está rodando e a URL da API.',
        });
      } else {
        setErrors({ form: 'E-mail ou código de acesso inválidos.' });
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { paddingTop: insets.top }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <Image 
            source={{ uri: 'https://via.placeholder.com/120x120?text=🏋️' }} 
            style={styles.logo}
          />
          <Text style={styles.title}>Bem-vindo ao BiaGym</Text>
          <Text style={styles.subtitle}>Entre para acessar seus treinos</Text>
        </View>

        <View style={styles.form}>
          {errors.form ? (
            <View style={styles.errorBanner}>
              <Text style={styles.errorBannerText}>{errors.form}</Text>
            </View>
          ) : null}

          <Input
            label="E-mail"
            placeholder="seu@email.com"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            error={errors.email}
            containerStyle={styles.input}
          />

          <Input
            label="Código de Acesso"
            placeholder="ABC12345"
            value={accessCode}
            onChangeText={setAccessCode}
            autoCapitalize="characters"
            error={errors.access_code}
            containerStyle={styles.input}
          />

          <Button
            title="Entrar"
            onPress={handleLogin}
            loading={isLoading}
            style={styles.button}
          />

          <View style={styles.forgotPassword}>
            <Text 
              style={styles.forgotText}
              onPress={() => navigation.navigate(Screens.REGISTER)}
            >
              Esqueceu seu código? Fale com o administrador.
            </Text>
          </View>

          <View style={styles.register}>
            <Text style={styles.registerText}>Não tem uma conta? </Text>
            <Text 
              style={styles.registerLink}
              onPress={() => navigation.navigate(Screens.REGISTER)}
            >
              Cadastre-se
            </Text>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingBottom: 32,
  },
  header: {
    alignItems: 'center',
    marginTop: 40,
    marginBottom: 40,
  },
  logo: {
    width: 120,
    height: 120,
    marginBottom: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: Colors.gray[900],
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: Colors.gray[500],
  },
  form: {
    width: '100%',
  },
  errorBanner: {
    backgroundColor: '#fee2e2',
    borderRadius: 10,
    padding: 12,
    marginBottom: 16,
  },
  errorBannerText: {
    color: '#b91c1c',
    fontSize: 14,
  },
  input: {
    marginBottom: 20,
  },
  button: {
    marginTop: 8,
  },
  forgotPassword: {
    alignItems: 'center',
    marginTop: 16,
  },
  forgotText: {
    color: Colors.primary[600],
    fontSize: 14,
    fontWeight: '500',
  },
  register: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 24,
  },
  registerText: {
    color: Colors.gray[600],
    fontSize: 14,
  },
  registerLink: {
    color: Colors.primary[600],
    fontSize: 14,
    fontWeight: '600',
  },
});