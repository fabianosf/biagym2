import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Switch, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuthStore } from '@/store/authStore';
import { Colors } from '@/constants';
import { Ionicons } from '@expo/vector-icons';

export const SettingsScreen = ({ navigation }: any) => {
  const insets = useSafeAreaInsets();
  const user = useAuthStore(state => state.user);
  const logout = useAuthStore(state => state.logout);

  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [emailNotifications, setEmailNotifications] = useState(true);
  const [workoutReminders, setWorkoutReminders] = useState(true);

  const handleLogout = () => {
    Alert.alert(
      'Sair da Conta',
      'Tem certeza que deseja sair?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Sair',
          style: 'destructive',
          onPress: async () => {
            await logout();
            navigation.reset({
              index: 0,
              routes: [{ name: 'login' }],
            });
          },
        },
      ]
    );
  };

  const handleClearCache = () => {
    Alert.alert(
      'Limpar Cache',
      'Deseja limpar o cache do aplicativo? Isso pode liberar espaço.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Limpar',
          onPress: () => Alert.alert('Sucesso', 'Cache limpo com sucesso!'),
        },
      ]
    );
  };

  const SettingItem = ({ 
    icon, 
    title, 
    subtitle, 
    rightElement, 
    onPress 
  }: any) => (
    <TouchableOpacity 
      style={styles.settingItem}
      onPress={onPress}
      disabled={!onPress}
    >
      <View style={styles.settingLeft}>
        <View style={styles.settingIcon}>
          <Ionicons name={icon} size={24} color={Colors.primary[600]} />
        </View>
        <View style={styles.settingText}>
          <Text style={styles.settingTitle}>{title}</Text>
          {subtitle && <Text style={styles.settingSubtitle}>{subtitle}</Text>}
        </View>
      </View>
      {rightElement || (
        onPress && <Ionicons name="chevron-forward" size={24} color={Colors.gray[400]} />
      )}
    </TouchableOpacity>
  );

  return (
    <ScrollView 
      style={[styles.container, { paddingTop: insets.top }]} 
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <Text style={styles.title}>Configurações</Text>
      </View>

      {/* Notifications Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Notificações</Text>
        
        <SettingItem
          icon="notifications"
          title="Notificações Push"
          subtitle="Receba notificações no seu dispositivo"
          rightElement={
            <Switch
              value={notificationsEnabled}
              onValueChange={setNotificationsEnabled}
              trackColor={{ false: Colors.gray[300], true: Colors.primary[600] }}
            />
          }
        />
        
        <SettingItem
          icon="mail"
          title="Notificações por E-mail"
          subtitle="Receba atualizações por e-mail"
          rightElement={
            <Switch
              value={emailNotifications}
              onValueChange={setEmailNotifications}
              trackColor={{ false: Colors.gray[300], true: Colors.primary[600] }}
            />
          }
        />
        
        <SettingItem
          icon="alarm"
          title="Lembretes de Treino"
          subtitle="Seja lembrado de treinar"
          rightElement={
            <Switch
              value={workoutReminders}
              onValueChange={setWorkoutReminders}
              trackColor={{ false: Colors.gray[300], true: Colors.primary[600] }}
            />
          }
        />
      </View>

      {/* Account Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Conta</Text>
        
        <SettingItem
          icon="person"
          title="Editar Perfil"
          subtitle="Atualize suas informações pessoais"
          onPress={() => navigation.navigate('profile')}
        />
        
        <SettingItem
          icon="lock-closed"
          title="Alterar Senha"
          subtitle="Mude sua senha de acesso"
          onPress={() => {}}
        />
        
        <SettingItem
          icon="shield-checkmark"
          title="Privacidade"
          subtitle="Gerencie suas preferências de privacidade"
          onPress={() => {}}
        />
      </View>

      {/* App Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Aplicativo</Text>
        
        <SettingItem
          icon="moon"
          title="Modo Escuro"
          subtitle="Ativar tema escuro"
          rightElement={
            <Switch
              value={false}
              onValueChange={() => {}}
              trackColor={{ false: Colors.gray[300], true: Colors.primary[600] }}
            />
          }
        />
        
        <SettingItem
          icon="language"
          title="Idioma"
          subtitle="Português (Brasil)"
          onPress={() => {}}
        />
        
        <SettingItem
          icon="information-circle"
          title="Sobre"
          subtitle="Versão 1.0.0"
          onPress={() => {}}
        />
        
        <SettingItem
          icon="trash"
          title="Limpar Cache"
          subtitle="Libere espaço no dispositivo"
          onPress={handleClearCache}
        />
      </View>

      {/* Support Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Suporte</Text>
        
        <SettingItem
          icon="help-circle"
          title="Central de Ajuda"
          subtitle="Perguntas frequentes e suporte"
          onPress={() => {}}
        />
        
        <SettingItem
          icon="chatbubble-ellipses"
          title="Fale Conosco"
          subtitle="Entre em contato com o suporte"
          onPress={() => {}}
        />
        
        <SettingItem
          icon="document-text"
          title="Termos de Uso"
          subtitle="Leia nossos termos e condições"
          onPress={() => {}}
        />
        
        <SettingItem
          icon="shield"
          title="Política de Privacidade"
          subtitle="Como usamos seus dados"
          onPress={() => {}}
        />
      </View>

      {/* Danger Zone */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Perigo</Text>
        
        <TouchableOpacity 
          style={styles.dangerButton}
          onPress={handleLogout}
        >
          <Ionicons name="log-out-outline" size={24} color={Colors.primary[600]} />
          <Text style={styles.dangerButtonText}>Sair da Conta</Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={[styles.dangerButton, styles.deleteAccountButton]}
          onPress={() => {
            Alert.alert(
              'Excluir Conta',
              'Tem certeza que deseja excluir sua conta? Esta ação não pode ser desfeita.',
              [
                { text: 'Cancelar', style: 'cancel' },
                {
                  text: 'Excluir',
                  style: 'destructive',
                },
              ]
            );
          }}
        >
          <Ionicons name="trash-outline" size={24} color={Colors.red[500]} />
          <Text style={[styles.dangerButtonText, styles.deleteAccountButtonText]}>Excluir Conta</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.footer}>
        <Text style={styles.footerText}>BiaGym v1.0.0</Text>
        <Text style={styles.footerText}>Feito com 💪</Text>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.gray[50],
  },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 20,
    paddingTop: 8,
    backgroundColor: Colors.white,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: Colors.gray[900],
  },
  section: {
    backgroundColor: Colors.white,
    marginTop: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  sectionTitle: {
    fontSize: 12,
    color: Colors.gray[500],
    marginBottom: 8,
    marginTop: 16,
    textTransform: 'uppercase',
    fontWeight: '600',
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.gray[100],
  },
  settingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  settingIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.primary[50],
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  settingText: {
    flex: 1,
  },
  settingTitle: {
    fontSize: 16,
    color: Colors.gray[900],
    fontWeight: '500',
  },
  settingSubtitle: {
    fontSize: 12,
    color: Colors.gray[500],
    marginTop: 2,
  },
  dangerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: Colors.primary[200],
    marginTop: 8,
    gap: 8,
  },
  dangerButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.primary[600],
  },
  deleteAccountButton: {
    borderColor: Colors.red[200],
    marginTop: 12,
  },
  deleteAccountButtonText: {
    color: Colors.red[500],
  },
  footer: {
    padding: 40,
    alignItems: 'center',
  },
  footerText: {
    fontSize: 12,
    color: Colors.gray[400],
    marginBottom: 4,
  },
});