import clsx from 'clsx'

type BadgeVariant = 'success' | 'warning' | 'danger' | 'info' | 'gray'

interface BadgeProps {
  variant?: BadgeVariant
  children: React.ReactNode
  className?: string
}

const variantClasses: Record<BadgeVariant, string> = {
  success:
    'bg-green-100 text-green-700 border-green-200 dark:bg-green-950/50 dark:text-green-300 dark:border-green-800',
  warning:
    'bg-yellow-100 text-yellow-700 border-yellow-200 dark:bg-yellow-950/40 dark:text-yellow-300 dark:border-yellow-800',
  danger:
    'bg-red-100 text-red-700 border-red-200 dark:bg-red-950/40 dark:text-red-300 dark:border-red-800',
  info:
    'bg-primary-50 text-primary-800 border-primary-100 dark:bg-primary-950/40 dark:text-primary-200 dark:border-primary-800',
  gray:
    'bg-gray-100 text-gray-600 border-gray-200 dark:bg-white/10 dark:text-gray-300 dark:border-gray-700',
}

export function Badge({ variant = 'gray', children, className }: BadgeProps) {
  return (
    <span
      className={clsx(
        'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border before:rounded-full before:w-1.5 before:h-1.5 before:bg-current',
        variantClasses[variant],
        className
      )}
    >
      {children}
    </span>
  )
}

export function StatusBadge({ status }: { status: string }) {
  const config: Record<string, { label: string; variant: BadgeVariant }> = {
    active: { label: 'Ativo', variant: 'success' },
    pending: { label: 'Pendente', variant: 'warning' },
    blocked: { label: 'Bloqueado', variant: 'danger' },
    completed: { label: 'Concluído', variant: 'info' },
    locked: { label: 'Bloqueado', variant: 'gray' },
  }

  const { label, variant } = config[status] ?? { label: status, variant: 'gray' as BadgeVariant }
  return <Badge variant={variant}>{label}</Badge>
}
