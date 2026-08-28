import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Input } from '@/components/Input';
import { Button } from '@/components/Button';
import { Screens } from '@/constants';
import { useThemedStyles } from '@/hooks/useThemedStyles';
import { useResponsive } from '@/hooks/useResponsive';
import type { ThemeColors } from '@/theme';
import api from '@/services/api';

interface RegisterForm {
  name: string;
  email: string;
  access_code: string;
  password: string;
  password_confirm: string;
  phone: string;
}

type FormErrors = Partial<Record<keyof RegisterForm | 'non_field_errors', string>>;

export const RegisterScreen = ({ navigation }: any) => {
  const insets = useSafeAreaInsets();
  const styles = useThemedStyles(createStyles);
  const layout = useResponsive();

  const [form, setForm] = useState<RegisterForm>({
    name: '',
    email: '',
    access_code: '',
    password: '',
    password_confirm: '',
    phone: '',
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [isLoading, setIsLoading] = useState(false);

  const setField = (key: keyof RegisterForm) => (value: string) =>
    setForm(prev => ({ ...prev, [key]: value }));

  const validate = (): boolean => {
    const newErrors: FormErrors = {};
    if (!form.name.trim()) newErrors.name = 'Nome é obrigatório.';
    if (!form.email.trim()) newErrors.email = 'E-mail é obrigatório.';
    if (!form.access_code.trim()) newErrors.access_code = 'Código de acesso é obrigatório.';
    if (!form.password) newErrors.password = 'Senha é obrigatória.';
    if (form.password.length < 8) newErrors.password = 'A senha deve ter pelo menos 8 caracteres.';
    if (form.password !== form.password_confirm)
      newErrors.password_confirm = 'As senhas não conferem.';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleRegister = async () => {
    if (!validate()) return;

    setIsLoading(true);
    setErrors({});

    try {
      await api.post('/users/', {
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        access_code: form.access_code.trim().toUpperCase(),
        password: form.password,
        password_confirm: form.password_confirm,
        phone: form.phone.trim() || undefined,
      });

      Alert.alert(
        'Cadastro realizado! 🎉',
        'Sua conta foi criada. Aguarde a ativação pelo administrador para fazer login.',
        [{ text: 'OK', onPress: () => navigation.navigate(Screens.LOGIN) }],
      );
    } catch (error: any) {
      if (error.response?.data) {
        const data = error.response.data;
        const mapped: FormErrors = {};

        // Map DRF field errors
        if (data.email) mapped.email = Array.isArray(data.email) ? data.email[0] : data.email;
        if (data.access_code)
          mapped.access_code = Array.isArray(data.access_code) ? data.access_code[0] : data.access_code;
        if (data.password)
          mapped.password = Array.isArray(data.password) ? data.password[0] : data.password;
        if (data.non_field_errors)
          mapped.non_field_errors = Array.isArray(data.non_field_errors)
            ? data.non_field_errors[0]
            : data.non_field_errors;

        setErrors(Object.keys(mapped).length ? mapped : { non_field_errors: 'Erro ao criar conta. Tente novamente.' });
      } else {
        setErrors({ non_field_errors: 'Sem conexão com o servidor. Verifique sua internet.' });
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
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingHorizontal: layout.contentPadding, alignItems: 'center' },
        ]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={[styles.formWrap, { maxWidth: layout.maxContentWidth, width: '100%' }]}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Criar Conta</Text>
          <Text style={styles.subtitle}>
            Você precisa de um código de acesso fornecido pela BiaGym.
          </Text>
        </View>

        {/* Global error */}
        {errors.non_field_errors ? (
          <View style={styles.errorBanner}>
            <Text style={styles.errorBannerText}>{errors.non_field_errors}</Text>
          </View>
        ) : null}

        {/* Form */}
        <View style={styles.form}>
          <Input
            label="Nome completo *"
            placeholder="Seu nome"
            value={form.name}
            onChangeText={setField('name')}
            autoCapitalize="words"
            error={errors.name}
            containerStyle={styles.input}
          />

          <Input
            label="E-mail *"
            placeholder="seu@email.com"
            value={form.email}
            onChangeText={setField('email')}
            keyboardType="email-address"
            autoCapitalize="none"
            error={errors.email}
            containerStyle={styles.input}
          />

          <Input
            label="Código de Acesso *"
            placeholder="ABC12345"
            value={form.access_code}
            onChangeText={setField('access_code')}
            autoCapitalize="characters"
            error={errors.access_code}
            containerStyle={styles.input}
          />

          <Input
            label="Senha *"
            placeholder="Mínimo 8 caracteres"
            value={form.password}
            onChangeText={setField('password')}
            secureTextEntry
            error={errors.password}
            containerStyle={styles.input}
          />

          <Input
            label="Confirmar senha *"
            placeholder="Repita sua senha"
            value={form.password_confirm}
            onChangeText={setField('password_confirm')}
            secureTextEntry
            error={errors.password_confirm}
            containerStyle={styles.input}
          />

          <Input
            label="Telefone (opcional)"
            placeholder="(11) 9 9999-9999"
            value={form.phone}
            onChangeText={setField('phone')}
            keyboardType="phone-pad"
            containerStyle={styles.input}
          />

          <Button
            title="Criar Conta"
            onPress={handleRegister}
            loading={isLoading}
            style={styles.button}
          />
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>Já tem uma conta? </Text>
          <TouchableOpacity onPress={() => navigation.navigate(Screens.LOGIN)}>
            <Text style={styles.footerLink}>Entrar</Text>
          </TouchableOpacity>
        </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.gray[50],
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 40,
  },
  formWrap: {
    width: '100%',
  },
  header: {
    marginTop: 32,
    marginBottom: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: colors.gray[900],
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 15,
    color: colors.gray[500],
    lineHeight: 22,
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
  form: {
    width: '100%',
  },
  input: {
    marginBottom: 16,
  },
  button: {
    marginTop: 8,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 28,
  },
  footerText: {
    color: colors.gray[600],
    fontSize: 14,
  },
  footerLink: {
    color: colors.primary[600],
    fontSize: 14,
    fontWeight: '600',
  },
});
