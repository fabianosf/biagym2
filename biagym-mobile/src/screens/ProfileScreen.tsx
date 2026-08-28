import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, Switch } from 'react-native';
import { AppImage } from '@/components/AppImage';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuthStore } from '@/store/authStore';
import { usePreferencesStore, useAppTheme } from '@/store/preferencesStore';
import { getThemeColors } from '@/theme';
import { useThemedStyles } from '@/hooks/useThemedStyles';
import type { ThemeColors } from '@/theme';
import { t } from '@/i18n';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import type { User } from '@/types';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

export const ProfileScreen = ({ navigation }: any) => {
  const insets = useSafeAreaInsets();
  const user = useAuthStore(state => state.user);
  const logout = useAuthStore(state => state.logout);
  const updateUser = useAuthStore(state => state.updateUser);
  const { isDark } = useAppTheme();
  const colors = getThemeColors(isDark);
  const styles = useThemedStyles(createStyles);
  const theme = usePreferencesStore(state => state.theme);
  const locale = usePreferencesStore(state => state.locale);
  const setTheme = usePreferencesStore(state => state.setTheme);
  const setLocale = usePreferencesStore(state => state.setLocale);
  
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    first_name: user?.first_name || '',
    last_name: user?.last_name || '',
    phone: user?.phone || '',
    weight: user?.weight?.toString() || '',
    height: user?.height?.toString() || '',
    fitness_goal: user?.fitness_goal || '',
  });

  const handleSave = async () => {
    try {
      await updateUser({
        first_name: formData.first_name,
        last_name: formData.last_name,
        phone: formData.phone || undefined,
        weight: formData.weight ? parseFloat(formData.weight) : undefined,
        height: formData.height ? parseFloat(formData.height) : undefined,
        fitness_goal: formData.fitness_goal || undefined,
      });
      setIsEditing(false);
      Alert.alert(t('settings.success'), t('profile.saveSuccess'));
    } catch (error) {
      Alert.alert(t('settings.danger'), t('profile.saveError'));
    }
  };

  const handleLogout = () => {
    Alert.alert(
      t('profile.logoutConfirmTitle'),
      t('profile.logoutConfirmMessage'),
      [
        { text: t('profile.cancel'), style: 'cancel' },
        {
          text: t('profile.logoutAction'),
          style: 'destructive',
          onPress: async () => {
            await logout();
          },
        },
      ]
    );
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('pt-BR');
  };

  if (!user) {
    return (
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <Text>{t('profile.loading')}</Text>
      </View>
    );
  }

  return (
    <ScrollView style={[styles.container, { paddingTop: insets.top }]} showsVerticalScrollIndicator={false}>
      {/* Header with Avatar */}
      <View style={styles.header}>
        <LinearGradient 
          colors={[colors.primary[600], colors.primary[700]]} 
          style={styles.headerGradient}
        >
          <View style={styles.avatarContainer}>
            {user.avatar_url ? (
              <AppImage source={{ uri: user.avatar_url }} style={styles.avatar} resizeMode="cover" />
            ) : (
              <View style={styles.avatarPlaceholder}>
                <Text style={styles.avatarText}>
                  {user.first_name?.[0] || user.email[0].toUpperCase()}
                </Text>
              </View>
            )}
            <TouchableOpacity style={styles.editAvatarButton}>
              <Ionicons name="camera" size={20} color="#fff" />
            </TouchableOpacity>
          </View>
          
          <Text style={styles.userName}>{[user.first_name, user.last_name].filter(Boolean).join(' ')}</Text>
          <Text style={styles.userEmail}>{user.email}</Text>
          
          <View style={styles.statusBadge}>
            <View style={[
              styles.statusDot,
              { backgroundColor: user.status === 'active' ? colors.green[500] : colors.gray[400] }
            ]} />
            <Text style={styles.statusText}>
              {user.status === 'active' ? t('profile.active') :
               user.status === 'pending' ? t('profile.pending') : t('profile.blocked')}
            </Text>
          </View>
        </LinearGradient>
      </View>

      {/* Edit Toggle */}
      {!isEditing && (
        <TouchableOpacity 
          style={styles.editButton}
          onPress={() => setIsEditing(true)}
        >
          <Ionicons name="create-outline" size={20} color={colors.primary[600]} />
          <Text style={styles.editButtonText}>{t('profile.editProfile')}</Text>
        </TouchableOpacity>
      )}

      {/* Profile Form */}
      <View style={styles.content}>
        {isEditing ? (
          <View style={styles.form}>
            <Input
              label="Nome"
              value={formData.first_name}
              onChangeText={(text) => setFormData({ ...formData, first_name: text })}
              style={styles.input}
            />
            <Input
              label="Sobrenome"
              value={formData.last_name}
              onChangeText={(text) => setFormData({ ...formData, last_name: text })}
              style={styles.input}
            />
            <Input
              label="Telefone"
              value={formData.phone}
              onChangeText={(text) => setFormData({ ...formData, phone: text })}
              keyboardType="phone-pad"
              style={styles.input}
            />
            <Input
              label="Peso (kg)"
              value={formData.weight}
              onChangeText={(text) => setFormData({ ...formData, weight: text })}
              keyboardType="numeric"
              style={styles.input}
            />
            <Input
              label="Altura (cm)"
              value={formData.height}
              onChangeText={(text) => setFormData({ ...formData, height: text })}
              keyboardType="numeric"
              style={styles.input}
            />
            <Input
              label="Objetivo Fitness"
              value={formData.fitness_goal}
              onChangeText={(text) => setFormData({ ...formData, fitness_goal: text })}
              style={styles.input}
            />
            
            <View style={styles.formButtons}>
              <Button
                title="Cancelar"
                onPress={() => setIsEditing(false)}
                variant="outline"
                style={styles.formButton}
              />
              <Button
                title="Salvar"
                onPress={handleSave}
                style={styles.formButton}
              />
            </View>
          </View>
        ) : (
          <View style={styles.info}>
            <View style={styles.infoGroup}>
              <Text style={styles.infoLabel}>Nome Completo</Text>
              <Text style={styles.infoValue}>{[user.first_name, user.last_name].filter(Boolean).join(' ')}</Text>
            </View>

            <View style={styles.infoGroup}>
              <Text style={styles.infoLabel}>E-mail</Text>
              <Text style={styles.infoValue}>{user.email}</Text>
            </View>

            {user.phone && (
              <View style={styles.infoGroup}>
                <Text style={styles.infoLabel}>Telefone</Text>
                <Text style={styles.infoValue}>{user.phone}</Text>
              </View>
            )}

            {user.birth_date && (
              <View style={styles.infoGroup}>
                <Text style={styles.infoLabel}>Data de Nascimento</Text>
                <Text style={styles.infoValue}>{formatDate(user.birth_date)}</Text>
              </View>
            )}

            {user.weight && (
              <View style={styles.infoGroup}>
                <Text style={styles.infoLabel}>Peso</Text>
                <Text style={styles.infoValue}>{user.weight} kg</Text>
              </View>
            )}

            {user.height && (
              <View style={styles.infoGroup}>
                <Text style={styles.infoLabel}>Altura</Text>
                <Text style={styles.infoValue}>{user.height} cm</Text>
              </View>
            )}

            {user.fitness_goal && (
              <View style={styles.infoGroup}>
                <Text style={styles.infoLabel}>Objetivo</Text>
                <Text style={styles.infoValue}>{user.fitness_goal}</Text>
              </View>
            )}

            <View style={styles.infoGroup}>
              <Text style={styles.infoLabel}>Membro desde</Text>
              <Text style={styles.infoValue}>{formatDate(user.created_at)}</Text>
            </View>
          </View>
        )}

        {/* Streak Info */}
        <View style={styles.streakCard}>
          <Ionicons name="flame" size={32} color={colors.primary[500]} />
          <View style={styles.streakContent}>
            <Text style={styles.streakTitle}>{t('profile.streak')}</Text>
            <Text style={styles.streakText}>
              {user.current_streak === 1
                ? t('profile.streakDay', { count: user.current_streak })
                : t('profile.streakDays', { count: user.current_streak })}
            </Text>
            <Text style={styles.strekSubtitle}>
              {user.longest_streak === 1
                ? t('profile.recordOne', { count: user.longest_streak })
                : t('profile.record', { count: user.longest_streak })}
            </Text>
          </View>
        </View>

        {/* Preferences */}
        <View style={[styles.preferencesCard, { backgroundColor: colors.white }]}>
          <Text style={[styles.preferencesTitle, { color: colors.gray[900] }]}>
            {t('profile.preferences')}
          </Text>

          <View style={styles.preferenceRow}>
            <View style={styles.preferenceInfo}>
              <Text style={[styles.preferenceLabel, { color: colors.gray[900] }]}>
                {t('profile.darkMode')}
              </Text>
            </View>
            <Switch
              value={theme === 'dark'}
              onValueChange={(value) => setTheme(value ? 'dark' : 'light')}
              trackColor={{ false: colors.gray[300], true: colors.primary[600] }}
            />
          </View>

          <Text style={[styles.preferenceLabel, { color: colors.gray[900], marginBottom: 8 }]}>
            {t('profile.language')}
          </Text>
          <View style={styles.langRow}>
            <TouchableOpacity
              style={[
                styles.langChip,
                { borderColor: colors.gray[200] },
                locale === 'pt' && { borderColor: colors.primary[600], backgroundColor: colors.primary[50] },
              ]}
              onPress={() => setLocale('pt')}
            >
              <Text
                style={[
                  styles.langChipText,
                  { color: colors.gray[600] },
                  locale === 'pt' && { color: colors.primary[600] },
                ]}
              >
                PT
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.langChip,
                { borderColor: colors.gray[200] },
                locale === 'en' && { borderColor: colors.primary[600], backgroundColor: colors.primary[50] },
              ]}
              onPress={() => setLocale('en')}
            >
              <Text
                style={[
                  styles.langChipText,
                  { color: colors.gray[600] },
                  locale === 'en' && { color: colors.primary[600] },
                ]}
              >
                EN
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Actions */}
        <View style={styles.actions}>
          <TouchableOpacity 
            style={styles.actionButton}
            onPress={() => navigation.navigate('settings')}
          >
            <Ionicons name="settings-outline" size={24} color={colors.gray[700]} />
            <Text style={styles.actionButtonText}>{t('profile.settings')}</Text>
            <Ionicons name="chevron-forward" size={24} color={colors.gray[400]} />
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.actionButton}
            onPress={() => navigation.navigate('notifications')}
          >
            <Ionicons name="notifications-outline" size={24} color={colors.gray[700]} />
            <Text style={styles.actionButtonText}>{t('profile.notifications')}</Text>
            <Ionicons name="chevron-forward" size={24} color={colors.gray[400]} />
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.actionButton, styles.logoutButton]}
            onPress={handleLogout}
          >
            <Ionicons name="log-out-outline" size={24} color={colors.primary[600]} />
            <Text style={[styles.actionButtonText, styles.logoutButtonText]}>{t('profile.logout')}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );
};

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.gray[50],
  },
  header: {
    paddingBottom: 40,
  },
  headerGradient: {
    paddingHorizontal: 20,
    paddingTop: 40,
    paddingBottom: 40,
    alignItems: 'center',
  },
  avatarContainer: {
    position: 'relative',
    marginBottom: 16,
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
  },
  avatarPlaceholder: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: colors.white,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    fontSize: 36,
    fontWeight: '700',
    color: colors.primary[600],
  },
  editAvatarButton: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.primary[600],
    justifyContent: 'center',
    alignItems: 'center',
  },
  userName: {
    fontSize: 24,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 4,
  },
  userEmail: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.75)',
    marginBottom: 16,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  statusText: {
    fontSize: 12,
    color: '#fff',
    fontWeight: '600',
  },
  editButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    margin: 20,
    backgroundColor: colors.white,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.primary[200],
    gap: 8,
  },
  editButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.primary[600],
  },
  content: {
    paddingHorizontal: 20,
  },
  form: {
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: colors.gray[200],
  },
  input: {
    marginBottom: 16,
  },
  formButtons: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  formButton: {
    flex: 1,
  },
  info: {
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: colors.gray[200],
  },
  infoGroup: {
    marginBottom: 20,
  },
  infoLabel: {
    fontSize: 12,
    color: colors.gray[500],
    marginBottom: 4,
    textTransform: 'uppercase',
  },
  infoValue: {
    fontSize: 16,
    color: colors.gray[900],
    fontWeight: '500',
  },
  streakCard: {
    flexDirection: 'row',
    backgroundColor: colors.primary[50],
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    marginVertical: 20,
    borderWidth: 1,
    borderColor: colors.primary[100],
  },
  streakContent: {
    flex: 1,
    marginLeft: 16,
  },
  streakTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.gray[900],
    marginBottom: 4,
  },
  streakText: {
    fontSize: 14,
    color: colors.gray[600],
    marginBottom: 2,
  },
  strekSubtitle: {
    fontSize: 12,
    color: colors.gray[500],
  },
  actions: {
    backgroundColor: colors.white,
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 20,
    borderWidth: 1,
    borderColor: colors.gray[200],
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray[100],
  },
  actionButtonText: {
    flex: 1,
    fontSize: 16,
    color: colors.gray[700],
    marginLeft: 12,
  },
  logoutButton: {
    borderBottomWidth: 0,
  },
  logoutButtonText: {
    color: colors.primary[600],
    fontWeight: '600',
  },
  preferencesCard: {
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
  },
  preferencesTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 16,
  },
  preferenceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  preferenceInfo: {
    flex: 1,
  },
  preferenceLabel: {
    fontSize: 15,
    fontWeight: '500',
  },
  langRow: {
    flexDirection: 'row',
    gap: 8,
  },
  langChip: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
  },
  langChipText: {
    fontSize: 13,
    fontWeight: '700',
  },
});