import { type HTMLAttributes } from 'react'
import clsx from 'clsx'

export function Table({ className, children, ...props }: HTMLAttributes<HTMLTableElement>) {
  return (
    <div className="table-box overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-700">
      <table className={clsx('w-full text-sm', className)} {...props}>
        {children}
      </table>
    </div>
  )
}

export function TableHead({ className, children, ...props }: HTMLAttributes<HTMLTableSectionElement>) {
  return (
    <thead
      className={clsx(
        'bg-gray-50 border-b border-gray-200 dark:bg-[#32182A] dark:border-gray-700',
        className,
      )}
      {...props}
    >
      {children}
    </thead>
  )
}

export function TableBody({ className, children, ...props }: HTMLAttributes<HTMLTableSectionElement>) {
  return (
    <tbody
      className={clsx(
        'divide-y divide-gray-100 bg-white dark:divide-gray-800 dark:bg-[#32182A]/60',
        className,
      )}
      {...props}
    >
      {children}
    </tbody>
  )
}

export function Th({ className, children, ...props }: HTMLAttributes<HTMLTableCellElement>) {
  return (
    <th
      className={clsx(
        'px-4 py-3 text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider',
        className,
      )}
      {...props}
    >
      {children}
    </th>
  )
}

export function Td({ className, children, ...props }: HTMLAttributes<HTMLTableCellElement>) {
  return (
    <td className={clsx('px-4 py-3 text-gray-700 dark:text-gray-200', className)} {...props}>
      {children}
    </td>
  )
}
