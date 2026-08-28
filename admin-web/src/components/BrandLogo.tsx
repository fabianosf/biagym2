import clsx from 'clsx'

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

const sizeClasses = {
  sm: 'w-9 h-9 rounded-xl text-lg',
  md: 'w-12 h-12 rounded-2xl text-2xl',
  lg: 'w-16 h-16 rounded-2xl text-3xl',
}

export function BrandLogo({ size = 'sm', className }: BrandLogoProps) {
  return (
    <div
      className={clsx(
        'bg-primary-600 flex items-center justify-center flex-shrink-0 shadow-sm',
        sizeClasses[size],
        className
      )}
    >
      <span className="text-white font-black leading-none">B</span>
    </div>
  )
}
