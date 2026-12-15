import { forwardRef, type SelectHTMLAttributes } from 'react'
import clsx from 'clsx'

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  error?: string
}

const Select = forwardRef<HTMLSelectElement, SelectProps>(({ className, error, children, ...props }, ref) => {
  return (
    <div className="ma-select">
      <select
        ref={ref}
        className={clsx(
          'w-full border rounded-lg px-3 py-2 text-sm transition-all outline-none appearance-none cursor-pointer',
          'text-gray-900 bg-white border-gray-300',
          'dark:bg-gray-900 dark:text-gray-100 dark:border-gray-700',
          error
            ? 'border-red-400 focus:ring-2 focus:ring-red-200'
            : 'border-gray-300 focus:ring-2 focus:ring-primary-200 focus:border-primary-600',
          className
        )}
        {...props}
      >
        {children}
      </select>
      {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
    </div>
  )
})

Select.displayName = 'Select'
export { Select }
