import clsx from 'clsx'

type BadgeVariant = 'success' | 'warning' | 'danger' | 'info' | 'gray'

interface BadgeProps {
  variant?: BadgeVariant
  children: React.ReactNode
  className?: string
}

const variantClasses: Record<BadgeVariant, string> = {
  success: 'bg-green-100 text-green-700 border-green-200',
  warning: 'bg-yellow-100 text-yellow-700 border-yellow-200',
  danger: 'bg-red-100 text-red-700 border-red-200',
  info: 'bg-blue-100 text-blue-700 border-blue-200',
  gray: 'bg-gray-100 text-gray-600 border-gray-200',
}

export function Badge({ variant = 'gray', children, className }: BadgeProps) {
  return (
    <span
      className={clsx(
        'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border',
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
