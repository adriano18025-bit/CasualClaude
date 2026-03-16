'use client'

import { clsx } from 'clsx'
import { Loader2 } from 'lucide-react'

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?:  'primary' | 'ghost' | 'social'
  loading?:  boolean
  fullWidth?: boolean
  children:  React.ReactNode
}

export default function Button({
  variant   = 'primary',
  loading   = false,
  fullWidth = true,
  children,
  className,
  disabled,
  ...props
}: ButtonProps) {
  return (
    <button
      disabled={disabled || loading}
      className={clsx(
        'relative flex items-center justify-center gap-2',
        'font-body font-semibold text-sm rounded-xl',
        'transition-all duration-200 active:scale-[0.98]',
        'disabled:opacity-40 disabled:cursor-not-allowed',
        fullWidth && 'w-full',

        variant === 'primary' && [
          'py-3.5 px-6 text-white',
          'bg-gradient-to-r from-primary to-primary-hover',
          'hover:shadow-glow-sm',
        ],

        variant === 'ghost' && [
          'py-3 px-6',
          'border border-border-medium text-text-secondary bg-transparent',
          'hover:border-border-strong hover:text-text-primary',
        ],

        variant === 'social' && [
          'py-3 px-4',
          'border border-border-medium bg-bg-elevated text-text-primary font-medium',
          'hover:border-border-strong',
        ],

        className,
      )}
      {...props}
    >
      {loading && (
        <Loader2 size={16} className="animate-spin absolute left-4" />
      )}
      <span className={loading ? 'opacity-0' : ''}>{children}</span>
    </button>
  )
}
