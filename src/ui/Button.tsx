import type { ButtonHTMLAttributes, ReactNode } from 'react'

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  children: ReactNode
  variant?: 'primary' | 'secondary'
}

export function Button({
  children,
  variant = 'primary',
  className = '',
  ...props
}: ButtonProps) {
  const variantClass = variant === 'primary'
    ? 'bg-primary text-white'
    : 'border border-border bg-surface text-primary'

  return (
    <button
      className={`min-h-touch rounded-lg px-4 py-2 text-base font-semibold ${variantClass} ${className}`}
      {...props}
    >
      {children}
    </button>
  )
}
