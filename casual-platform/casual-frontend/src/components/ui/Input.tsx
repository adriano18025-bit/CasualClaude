'use client'

import { forwardRef, useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { clsx } from 'clsx'

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label:   string
  error?:  string
  icon?:   React.ReactNode
}

const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, icon, type = 'text', className, ...props }, ref) => {
    const [showPassword, setShowPassword] = useState(false)
    const isPassword = type === 'password'
    const inputType  = isPassword ? (showPassword ? 'text' : 'password') : type

    return (
      <div className="relative w-full group">
        {/* Icon */}
        {icon && (
          <span className="absolute left-0 top-3 text-text-muted group-focus-within:text-primary transition-colors duration-200">
            {icon}
          </span>
        )}

        {/* Input */}
        <input
          ref={ref}
          type={inputType}
          placeholder=" "
          className={clsx(
            'peer w-full bg-transparent pt-5 pb-2 text-sm text-text-primary',
            'border-b border-border-medium focus:border-primary focus:outline-none',
            'transition-colors duration-200 placeholder-transparent',
            icon  ? 'pl-7' : 'pl-0',
            error ? 'border-error focus:border-error' : '',
            className
          )}
          {...props}
        />

        {/* Floating label */}
        <label
          className={clsx(
            'absolute left-0 top-3 text-sm text-text-muted pointer-events-none',
            'transition-all duration-200',
            'peer-placeholder-shown:top-3 peer-placeholder-shown:text-sm',
            'peer-focus:-top-0.5 peer-focus:text-xs peer-focus:text-primary',
            'peer-[:not(:placeholder-shown)]:-top-0.5 peer-[:not(:placeholder-shown)]:text-xs',
            error ? 'text-error peer-focus:text-error' : '',
            icon ? 'left-7' : 'left-0',
          )}
        >
          {label}
        </label>

        {/* Password toggle */}
        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-0 top-3 text-text-muted hover:text-text-primary transition-colors"
            tabIndex={-1}
          >
            {showPassword
              ? <EyeOff size={16} />
              : <Eye     size={16} />
            }
          </button>
        )}

        {/* Error message */}
        {error && (
          <p className="mt-1.5 text-xs text-error">{error}</p>
        )}
      </div>
    )
  }
)

Input.displayName = 'Input'
export default Input
