/**
 * @file Input.tsx
 * @description Styled text input component with Evergreen design theme.
 */

import React from 'react'

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
    label?: string
    error?: string
}

export function Input({
    label,
    error,
    className = '',
    id,
    ...props
}: InputProps): React.JSX.Element {
    const inputId = id ?? (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined)

    return (
        <div className="flex flex-col gap-1">
            {label && (
                <label htmlFor={inputId} className="text-label-caps font-label-caps text-on-surface-variant">
                    {label}
                </label>
            )}
            <input
                id={inputId}
                className={[
                    'w-full rounded-lg border border-outline-variant/20 bg-surface-container-high px-3 py-2',
                    'text-body-md text-on-surface placeholder:text-on-surface-variant',
                    'focus:border-primary focus:outline-none',
                    'focus:ring-1 focus:ring-primary/50',
                    'transition-colors duration-150',
                    error ? 'border-red-500' : '',
                    className,
                ]
                    .filter(Boolean)
                    .join(' ')}
                {...props}
            />
            {error && <p className="text-xs text-red-400">{error}</p>}
        </div>
    )
}
