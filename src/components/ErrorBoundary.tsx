/**
 * @file ErrorBoundary.tsx
 * @description React class component error boundary. Catches render errors in the
 * component subtree and displays a styled error screen with a retry button.
 */

import React from 'react'

interface Props {
    children: React.ReactNode
}

interface State {
    hasError: boolean
    message: string
}

export class ErrorBoundary extends React.Component<Props, State> {
    constructor(props: Props) {
        super(props)
        this.state = { hasError: false, message: '' }
    }

    static getDerivedStateFromError(error: unknown): State {
        const message = error instanceof Error ? error.message : String(error)
        return { hasError: true, message }
    }

    override componentDidCatch(error: unknown, info: React.ErrorInfo): void {
        console.error('[ErrorBoundary]', error, info.componentStack)
    }

    private handleRetry = (): void => {
        this.setState({ hasError: false, message: '' })
    }

    override render(): React.ReactNode {
        if (this.state.hasError) {
            return (
                <div className="flex h-full flex-col items-center justify-center gap-4 bg-evergreen-bg p-8 text-center">
                    <div className="flex h-14 w-14 items-center justify-center rounded-full bg-red-900/30">
                        <svg
                            className="h-7 w-7 text-red-400"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth={1.5}
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                        >
                            <circle cx="12" cy="12" r="9" />
                            <line x1="12" y1="8" x2="12" y2="12" />
                            <line x1="12" y1="16" x2="12.01" y2="16" />
                        </svg>
                    </div>
                    <div className="flex flex-col gap-1">
                        <p className="text-sm font-semibold text-evergreen-text">Something went wrong</p>
                        {this.state.message && (
                            <p className="max-w-xs break-words text-xs text-evergreen-muted">
                                {this.state.message}
                            </p>
                        )}
                    </div>
                    <button
                        type="button"
                        onClick={this.handleRetry}
                        className="rounded border border-evergreen-border px-4 py-2 text-sm text-evergreen-text transition-colors hover:border-evergreen-accent hover:text-evergreen-accent-bright"
                    >
                        Try again
                    </button>
                </div>
            )
        }

        return this.props.children
    }
}
