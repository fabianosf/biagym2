import { useEffect, useState } from 'react'
import { User, Lock, Server, Shield, Moon, Languages } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { format } from 'date-fns'
import { ptBR, enUS } from 'date-fns/locale'
import clsx from 'clsx'
import { MainLayout } from '../layouts/MainLayout'
import { Card, CardHeader, CardTitle } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { Label } from '../components/ui/Label'
import { FileUpload } from '../components/ui/FileUpload'
import { settingsService } from '../services/settingsService'
import { getApiBaseUrl } from '../services/api'
import { useAdminAuthStore } from '../store/adminAuthStore'
import { usePreferencesStore } from '../store/preferencesStore'
import { useTranslation } from '../i18n/useTranslation'
import { useToast } from '../lib/toast'
import type { AuthUser } from '../types'

interface ProfileForm {
  first_name: string
  last_name: string
  phone: string
}

interface PasswordForm {
  old_password: string
  new_password1: string
  new_password2: string
}

export default function Settings() {
  const toast = useToast()
  const { t, locale } = useTranslation()
  const setUser = useAdminAuthStore((s) => s.setUser)
  const storeUser = useAdminAuthStore((s) => s.user)
  const theme = usePreferencesStore((s) => s.theme)
  const setTheme = usePreferencesStore((s) => s.setTheme)
  const setLocale = usePreferencesStore((s) => s.setLocale)

  const [profile, setProfile] = useState<AuthUser | null>(null)
  const [avatarUrl, setAvatarUrl] = useState('')
  const [loading, setLoading] = useState(true)

  const profileForm = useForm<ProfileForm>({
    defaultValues: { first_name: '', last_name: '', phone: '' },
  })

  const passwordForm = useForm<PasswordForm>({
    defaultValues: { old_password: '', new_password1: '', new_password2: '' },
  })

  const statusLabels: Record<AuthUser['status'], string> = {
    active: t('settings.statusActive'),
    pending: t('settings.statusPending'),
    blocked: t('settings.statusBlocked'),
  }

  useEffect(() => {
    settingsService
      .getProfile()
      .then((user) => {
        setProfile(user)
        setAvatarUrl(user.avatar_url ?? '')
        profileForm.reset({
          first_name: user.first_name ?? '',
          last_name: user.last_name ?? '',
          phone: user.phone ?? '',
        })
      })
      .catch(() => toast.error(t('settings.loadingError')))
      .finally(() => setLoading(false))
  }, [toast, locale])

  const onSaveProfile = async (values: ProfileForm) => {
    const userId = profile?.id ?? storeUser?.id
    if (!userId) return

    try {
      const updated = await settingsService.updateProfile(userId, {
        first_name: values.first_name.trim(),
        last_name: values.last_name.trim(),
        phone: values.phone.trim() || undefined,
        avatar_url: avatarUrl || undefined,
      })
      setProfile(updated)
      setUser(updated)
      toast.success(t('settings.profileSaved'))
    } catch (err: unknown) {
      const message =
        err && typeof err === 'object' && 'readableMessage' in err
          ? String((err as { readableMessage: string }).readableMessage)
          : t('settings.profileError')
      toast.error(message)
    }
  }

  const onChangePassword = async (values: PasswordForm) => {
    if (values.new_password1 !== values.new_password2) {
      passwordForm.setError('new_password2', { message: t('settings.passwordsMismatch') })
      return
    }

    try {
      await settingsService.changePassword(values)
      passwordForm.reset()
      toast.success(t('settings.passwordChanged'))
    } catch (err: unknown) {
      const message =
        err && typeof err === 'object' && 'readableMessage' in err
          ? String((err as { readableMessage: string }).readableMessage)
          : t('settings.passwordError')
      toast.error(message)
    }
  }

  const apiUrl = getApiBaseUrl()
  const dateLocale = locale === 'en' ? enUS : ptBR

  if (loading) {
    return (
      <MainLayout title={t('settings.title')}>
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin w-10 h-10 border-4 border-primary-600 border-t-transparent rounded-full" />
        </div>
      </MainLayout>
    )
  }

  return (
    <MainLayout title={t('settings.title')} subtitle={t('settings.subtitle')}>
      <div className="max-w-3xl space-y-6">
        {/* Aparência */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Moon size={18} className="text-primary-600" />
              <CardTitle>{t('settings.appearance')}</CardTitle>
            </div>
          </CardHeader>

          <div className="space-y-6">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                  {t('settings.darkMode')}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  {t('settings.darkModeHint')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                className={clsx(
                  'relative w-12 h-7 rounded-full transition-colors flex-shrink-0',
                  theme === 'dark' ? 'bg-primary-600' : 'bg-gray-300 dark:bg-gray-600'
                )}
                aria-pressed={theme === 'dark'}
              >
                <span
                  className={clsx(
                    'absolute top-1 left-1 w-5 h-5 rounded-full bg-white shadow transition-transform',
                    theme === 'dark' && 'translate-x-5'
                  )}
                />
              </button>
            </div>

            <div>
              <div className="flex items-center gap-2 mb-3">
                <Languages size={16} className="text-gray-500" />
                <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                  {t('settings.language')}
                </p>
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400 mb-3">
                {t('settings.languageHint')}
              </p>
              <div className="flex gap-2">
                {(['pt', 'en'] as const).map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => setLocale(lang)}
                    className={clsx(
                      'flex-1 py-2.5 rounded-xl text-sm font-medium border transition-all',
                      locale === lang
                        ? 'border-primary-600 bg-primary-50 dark:bg-primary-950/40 text-primary-600'
                        : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:border-gray-300'
                    )}
                  >
                    {lang === 'pt' ? t('settings.langPt') : t('settings.langEn')}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </Card>

        {/* Perfil */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <User size={18} className="text-primary-600" />
              <CardTitle>{t('settings.profile')}</CardTitle>
            </div>
          </CardHeader>

          <form onSubmit={profileForm.handleSubmit(onSaveProfile)} className="space-y-5">
            <FileUpload
              kind="image"
              folder="avatars"
              value={avatarUrl}
              onChange={setAvatarUrl}
              label={t('settings.profilePhoto')}
              hint={t('settings.profilePhotoHint')}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="first_name">{t('settings.firstName')} *</Label>
                <Input
                  id="first_name"
                  {...profileForm.register('first_name', { required: t('settings.firstNameRequired') })}
                  error={profileForm.formState.errors.first_name?.message}
                />
              </div>
              <div>
                <Label htmlFor="last_name">{t('settings.lastName')}</Label>
                <Input id="last_name" {...profileForm.register('last_name')} />
              </div>
            </div>

            <div>
              <Label htmlFor="phone">{t('settings.phone')}</Label>
              <Input
                id="phone"
                placeholder="(11) 99999-9999"
                {...profileForm.register('phone')}
              />
            </div>

            <Button type="submit" isLoading={profileForm.formState.isSubmitting}>
              {t('settings.saveProfile')}
            </Button>
          </form>
        </Card>

        {/* Conta */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Shield size={18} className="text-primary-600" />
              <CardTitle>{t('settings.account')}</CardTitle>
            </div>
          </CardHeader>

          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div>
              <dt className="text-gray-500 dark:text-gray-400 mb-1">{t('settings.email')}</dt>
              <dd className="font-medium text-gray-900 dark:text-gray-100">{profile?.email}</dd>
            </div>
            <div>
              <dt className="text-gray-500 dark:text-gray-400 mb-1">{t('settings.role')}</dt>
              <dd className="font-medium text-gray-900 dark:text-gray-100">{t('settings.roleAdmin')}</dd>
            </div>
            <div>
              <dt className="text-gray-500 dark:text-gray-400 mb-1">{t('settings.status')}</dt>
              <dd className="font-medium text-gray-900 dark:text-gray-100">
                {profile ? statusLabels[profile.status] : '—'}
              </dd>
            </div>
            <div>
              <dt className="text-gray-500 dark:text-gray-400 mb-1">{t('settings.memberSince')}</dt>
              <dd className="font-medium text-gray-900 dark:text-gray-100">
                {profile?.created_at
                  ? format(new Date(profile.created_at), 'PPP', { locale: dateLocale })
                  : '—'}
              </dd>
            </div>
          </dl>
        </Card>

        {/* Senha */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Lock size={18} className="text-primary-600" />
              <CardTitle>{t('settings.password')}</CardTitle>
            </div>
          </CardHeader>

          <form onSubmit={passwordForm.handleSubmit(onChangePassword)} className="space-y-4">
            <div>
              <Label htmlFor="old_password">{t('settings.currentPassword')} *</Label>
              <Input
                id="old_password"
                type="password"
                autoComplete="current-password"
                {...passwordForm.register('old_password', { required: t('settings.currentPasswordRequired') })}
                error={passwordForm.formState.errors.old_password?.message}
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="new_password1">{t('settings.newPassword')} *</Label>
                <Input
                  id="new_password1"
                  type="password"
                  autoComplete="new-password"
                  {...passwordForm.register('new_password1', {
                    required: t('settings.newPasswordRequired'),
                    minLength: { value: 8, message: t('settings.minPassword') },
                  })}
                  error={passwordForm.formState.errors.new_password1?.message}
                />
              </div>
              <div>
                <Label htmlFor="new_password2">{t('settings.confirmPassword')} *</Label>
                <Input
                  id="new_password2"
                  type="password"
                  autoComplete="new-password"
                  {...passwordForm.register('new_password2', { required: t('settings.confirmPasswordRequired') })}
                  error={passwordForm.formState.errors.new_password2?.message}
                />
              </div>
            </div>
            <Button type="submit" variant="secondary" isLoading={passwordForm.formState.isSubmitting}>
              {t('settings.updatePassword')}
            </Button>
          </form>
        </Card>

        {/* Sistema */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Server size={18} className="text-primary-600" />
              <CardTitle>{t('settings.system')}</CardTitle>
            </div>
          </CardHeader>

          <dl className="space-y-3 text-sm">
            <div>
              <dt className="text-gray-500 dark:text-gray-400 mb-1">{t('settings.app')}</dt>
              <dd className="font-medium text-gray-900 dark:text-gray-100">Mãe Atleta Admin v1.0.0</dd>
            </div>
            <div>
              <dt className="text-gray-500 dark:text-gray-400 mb-1">{t('settings.api')}</dt>
              <dd className="font-mono text-xs text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-gray-800 px-3 py-2 rounded-lg border border-gray-100 dark:border-gray-700">
                {apiUrl}
              </dd>
            </div>
          </dl>
        </Card>
      </div>
    </MainLayout>
  )
}
