import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  Alert,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuthStore } from '@/store/authStore';
import { usePreferencesStore, useAppTheme } from '@/store/preferencesStore';
import { getThemeColors, type ThemeColors } from '@/theme';
import { t } from '@/i18n';
import { Ionicons } from '@expo/vector-icons';

export const SettingsScreen = ({ navigation }: any) => {
  const insets = useSafeAreaInsets();
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const { isDark } = useAppTheme();
  const colors = getThemeColors(isDark);
  const styles = useMemo(() => createStyles(colors), [isDark]);

  const theme = usePreferencesStore((state) => state.theme);
  const locale = usePreferencesStore((state) => state.locale);
  const setTheme = usePreferencesStore((state) => state.setTheme);
  const setLocale = usePreferencesStore((state) => state.setLocale);

  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [emailNotifications, setEmailNotifications] = useState(true);
  const [workoutReminders, setWorkoutReminders] = useState(true);

  useEffect(() => {
    navigation.setOptions({ title: t('screens.settings') });
  }, [navigation, locale]);

  const handleLogout = () => {
    Alert.alert(t('settings.logoutConfirmTitle'), t('settings.logoutConfirmMessage'), [
      { text: t('settings.cancel'), style: 'cancel' },
      {
        text: t('settings.logoutAction'),
        style: 'destructive',
        onPress: async () => {
          await logout();
          navigation.reset({
            index: 0,
            routes: [{ name: 'login' }],
          });
        },
      },
    ]);
  };

  const handleClearCache = () => {
    Alert.alert(t('settings.clearCacheTitle'), t('settings.clearCacheMessage'), [
      { text: t('settings.cancel'), style: 'cancel' },
      {
        text: t('settings.clear'),
        onPress: () => Alert.alert(t('settings.success'), t('settings.clearCacheSuccess')),
      },
    ]);
  };

  const SettingItem = ({
    icon,
    title,
    subtitle,
    rightElement,
    onPress,
  }: {
    icon: keyof typeof Ionicons.glyphMap;
    title: string;
    subtitle?: string;
    rightElement?: React.ReactNode;
    onPress?: () => void;
  }) => (
    <TouchableOpacity
      style={styles.settingItem}
      onPress={onPress}
      disabled={!onPress}
      activeOpacity={onPress ? 0.7 : 1}
    >
      <View style={styles.settingLeft}>
        <View style={styles.settingIcon}>
          <Ionicons name={icon} size={24} color={colors.primary[600]} />
        </View>
        <View style={styles.settingText}>
          <Text style={styles.settingTitle}>{title}</Text>
          {subtitle ? <Text style={styles.settingSubtitle}>{subtitle}</Text> : null}
        </View>
      </View>
      {rightElement ||
        (onPress && <Ionicons name="chevron-forward" size={24} color={colors.gray[400]} />)}
    </TouchableOpacity>
  );

  return (
    <ScrollView
      style={[styles.container, { paddingTop: insets.top }]}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <Text style={styles.title}>{t('settings.title')}</Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{t('settings.app')}</Text>

        <SettingItem
          icon="moon"
          title={t('settings.darkMode')}
          subtitle={t('settings.darkModeHint')}
          rightElement={
            <Switch
              value={theme === 'dark'}
              onValueChange={(value) => setTheme(value ? 'dark' : 'light')}
              trackColor={{ false: colors.gray[300], true: colors.primary[600] }}
            />
          }
        />

        <View style={styles.languageBlock}>
          <View style={styles.settingLeft}>
            <View style={styles.settingIcon}>
              <Ionicons name="language" size={24} color={colors.primary[600]} />
            </View>
            <View style={styles.settingText}>
              <Text style={styles.settingTitle}>{t('settings.language')}</Text>
              <Text style={styles.settingSubtitle}>
                {locale === 'pt' ? t('settings.languagePt') : t('settings.languageEn')}
              </Text>
            </View>
          </View>
        </View>
        <View style={styles.languageRow}>
          <TouchableOpacity
            style={[styles.langChip, locale === 'pt' && styles.langChipActive]}
            onPress={() => setLocale('pt')}
          >
            <Text style={[styles.langChipText, locale === 'pt' && styles.langChipTextActive]}>
              {t('settings.languagePt')}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.langChip, locale === 'en' && styles.langChipActive]}
            onPress={() => setLocale('en')}
          >
            <Text style={[styles.langChipText, locale === 'en' && styles.langChipTextActive]}>
              {t('settings.languageEn')}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{t('settings.notifications')}</Text>

        <SettingItem
          icon="notifications"
          title={t('settings.push')}
          subtitle={t('settings.pushHint')}
          rightElement={
            <Switch
              value={notificationsEnabled}
              onValueChange={setNotificationsEnabled}
              trackColor={{ false: colors.gray[300], true: colors.primary[600] }}
            />
          }
        />

        <SettingItem
          icon="mail"
          title={t('settings.email')}
          subtitle={t('settings.emailHint')}
          rightElement={
            <Switch
              value={emailNotifications}
              onValueChange={setEmailNotifications}
              trackColor={{ false: colors.gray[300], true: colors.primary[600] }}
            />
          }
        />

        <SettingItem
          icon="alarm"
          title={t('settings.reminders')}
          subtitle={t('settings.remindersHint')}
          rightElement={
            <Switch
              value={workoutReminders}
              onValueChange={setWorkoutReminders}
              trackColor={{ false: colors.gray[300], true: colors.primary[600] }}
            />
          }
        />
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{t('settings.account')}</Text>

        <SettingItem
          icon="person"
          title={t('settings.editProfile')}
          subtitle={t('settings.editProfileHint')}
          onPress={() => navigation.navigate('profile')}
        />

        <SettingItem
          icon="lock-closed"
          title={t('settings.changePassword')}
          subtitle={t('settings.changePasswordHint')}
          onPress={() => {}}
        />

        <SettingItem
          icon="shield-checkmark"
          title={t('settings.privacy')}
          subtitle={t('settings.privacyHint')}
          onPress={() => {}}
        />
      </View>

      <View style={styles.section}>
        <SettingItem
          icon="information-circle"
          title={t('settings.about')}
          subtitle={t('settings.aboutVersion')}
          onPress={() => {}}
        />

        <SettingItem
          icon="trash"
          title={t('settings.clearCache')}
          subtitle={t('settings.clearCacheHint')}
          onPress={handleClearCache}
        />
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{t('settings.support')}</Text>

        <SettingItem
          icon="help-circle"
          title={t('settings.help')}
          subtitle={t('settings.helpHint')}
          onPress={() => {}}
        />

        <SettingItem
          icon="chatbubble-ellipses"
          title={t('settings.contact')}
          subtitle={t('settings.contactHint')}
          onPress={() => {}}
        />

        <SettingItem
          icon="document-text"
          title={t('settings.terms')}
          subtitle={t('settings.termsHint')}
          onPress={() => {}}
        />

        <SettingItem
          icon="shield"
          title={t('settings.privacyPolicy')}
          subtitle={t('settings.privacyPolicyHint')}
          onPress={() => {}}
        />
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{t('settings.danger')}</Text>

        <TouchableOpacity style={styles.dangerButton} onPress={handleLogout}>
          <Ionicons name="log-out-outline" size={24} color={colors.primary[600]} />
          <Text style={styles.dangerButtonText}>{t('settings.logout')}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.dangerButton, styles.deleteAccountButton]}
          onPress={() => {
            Alert.alert(t('settings.deleteAccountTitle'), t('settings.deleteAccountMessage'), [
              { text: t('settings.cancel'), style: 'cancel' },
              { text: t('settings.delete'), style: 'destructive' },
            ]);
          }}
        >
          <Ionicons name="trash-outline" size={24} color={colors.red[500]} />
          <Text style={[styles.dangerButtonText, styles.deleteAccountButtonText]}>
            {t('settings.deleteAccount')}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.footer}>
        <Text style={styles.footerText}>BiaGym {t('settings.aboutVersion')}</Text>
        <Text style={styles.footerText}>{t('settings.footerMade')}</Text>
        {user?.email ? <Text style={styles.footerText}>{user.email}</Text> : null}
      </View>
    </ScrollView>
  );
};

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.gray[50],
    } as ViewStyle,
    header: {
      paddingHorizontal: 20,
      paddingBottom: 20,
      paddingTop: 8,
      backgroundColor: colors.white,
    } as ViewStyle,
    title: {
      fontSize: 28,
      fontWeight: '700',
      color: colors.gray[900],
    } as TextStyle,
    section: {
      backgroundColor: colors.white,
      marginTop: 20,
      paddingHorizontal: 16,
      paddingVertical: 8,
    } as ViewStyle,
    sectionTitle: {
      fontSize: 12,
      color: colors.gray[500],
      marginBottom: 8,
      marginTop: 16,
      textTransform: 'uppercase',
      fontWeight: '600',
    } as TextStyle,
    settingItem: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: 12,
      borderBottomWidth: 1,
      borderBottomColor: colors.gray[100],
    } as ViewStyle,
    settingLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      flex: 1,
    } as ViewStyle,
    settingIcon: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: colors.primary[50],
      justifyContent: 'center',
      alignItems: 'center',
      marginRight: 12,
    } as ViewStyle,
    settingText: {
      flex: 1,
    } as ViewStyle,
    settingTitle: {
      fontSize: 16,
      color: colors.gray[900],
      fontWeight: '500',
    } as TextStyle,
    settingSubtitle: {
      fontSize: 12,
      color: colors.gray[500],
      marginTop: 2,
    } as TextStyle,
    languageBlock: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: 12,
    } as ViewStyle,
    languageRow: {
      flexDirection: 'row',
      gap: 8,
      paddingBottom: 12,
    } as ViewStyle,
    langChip: {
      flex: 1,
      paddingVertical: 10,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.gray[200],
      alignItems: 'center',
    } as ViewStyle,
    langChipActive: {
      borderColor: colors.primary[600],
      backgroundColor: colors.primary[50],
    } as ViewStyle,
    langChipText: {
      fontSize: 13,
      fontWeight: '600',
      color: colors.gray[600],
    } as TextStyle,
    langChipTextActive: {
      color: colors.primary[600],
    } as TextStyle,
    dangerButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 16,
      borderRadius: 12,
      borderWidth: 2,
      borderColor: colors.primary[200],
      marginTop: 8,
      gap: 8,
    } as ViewStyle,
    dangerButtonText: {
      fontSize: 16,
      fontWeight: '600',
      color: colors.primary[600],
    } as TextStyle,
    deleteAccountButton: {
      borderColor: colors.red[200],
      marginTop: 12,
    } as ViewStyle,
    deleteAccountButtonText: {
      color: colors.red[500],
    } as TextStyle,
    footer: {
      padding: 40,
      alignItems: 'center',
    } as ViewStyle,
    footerText: {
      fontSize: 12,
      color: colors.gray[400],
      marginBottom: 4,
    } as TextStyle,
  });
}
