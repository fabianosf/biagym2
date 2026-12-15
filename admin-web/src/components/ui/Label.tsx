import { type LabelHTMLAttributes } from 'react'
import clsx from 'clsx'

export function Label({ className, children, ...props }: LabelHTMLAttributes<HTMLLabelElement>) {
  return (
    <label className={clsx('block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-2', className)} {...props}>
      {children}
    </label>
  )
}
