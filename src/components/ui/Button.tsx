/**
 * @file Button.tsx
 * @description Reusable button component with multiple variants and sizes.
 */

import React from 'react'
import { Spinner } from './Spinner'

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger'
type ButtonSize = 'sm' | 'md' | 'lg'

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
    variant?: ButtonVariant
    size?: ButtonSize
    loading?: boolean
}

const variantClasses: Record<ButtonVariant, string> = {
    primary: 'bg-primary text-on-primary hover:bg-primary/80',
    secondary:
        'bg-transparent border border-outline-variant hover:border-primary text-on-surface',
    ghost: 'bg-transparent hover:bg-surface-container text-on-surface',
    danger: 'bg-red-900/40 hover:bg-red-800/60 text-red-300',
}

const sizeClasses: Record<ButtonSize, string> = {
    sm: 'px-2 py-1 text-xs',
    md: 'px-4 py-2 text-sm',
    lg: 'px-6 py-3 text-base',
}

export function Button({
    variant = 'primary',
    size = 'md',
    loading = false,
    disabled,
    children,
    className = '',
    ...props
}: ButtonProps): React.JSX.Element {
    return (
        <button
            disabled={disabled ?? loading}
            className={[
                'inline-flex items-center justify-center gap-2 rounded font-medium',
                'transition-colors duration-150 focus:outline-none',
                'focus-visible:ring-2 focus-visible:ring-primary/50',
                'disabled:cursor-not-allowed disabled:opacity-50',
                variantClasses[variant],
                sizeClasses[size],
                className,
            ]
                .filter(Boolean)
                .join(' ')}
            {...props}
        >
            {loading ? <Spinner size="sm" /> : children}
        </button>
    )
}
