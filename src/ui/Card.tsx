import type { HTMLAttributes, ReactNode } from 'react'

type CardProps = HTMLAttributes<HTMLElement> & {
  children: ReactNode
}

export function Card({ children, className = '', ...props }: CardProps) {
  return (
    <article
      className={`rounded-xl border border-border bg-surface p-4 ${className}`}
      {...props}
    >
      {children}
    </article>
  )
}
