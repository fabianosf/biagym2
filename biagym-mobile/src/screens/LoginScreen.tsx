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
  const [errors, setErrors] = useState<{ email?: string; access_code?: string }>({});
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = async () => {
    setErrors({});
    setIsLoading(true);

    try {
      await login(email, accessCode);
      // Navigation will be handled by auth state
    } catch (error: any) {
      if (error.response?.data) {
        setErrors(error.response.data);
      } else {
        setErrors({ access_code: 'E-mail ou código de acesso inválidos' });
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