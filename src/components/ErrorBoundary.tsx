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
                <div className="flex h-full flex-col items-center justify-center gap-4 bg-background p-8 text-center">
                    <div className="flex h-14 w-14 items-center justify-center rounded-full bg-error/20">
                        <span className="material-symbols-outlined text-error text-[28px]">error</span>
                    </div>
                    <div className="flex flex-col gap-1">
                        <p className="text-body-md font-semibold text-on-surface">Something went wrong</p>
                        {this.state.message && (
                            <p className="max-w-xs break-words text-code-sm font-code-sm text-on-surface-variant">
                                {this.state.message}
                            </p>
                        )}
                    </div>
                    <button
                        type="button"
                        onClick={this.handleRetry}
                        className="rounded-lg border border-outline-variant px-4 py-2 text-label-caps font-label-caps text-on-surface-variant transition-colors hover:border-primary hover:text-primary"
                    >
                        Try again
                    </button>
                </div>
            )
        }

        return this.props.children
    }
}
