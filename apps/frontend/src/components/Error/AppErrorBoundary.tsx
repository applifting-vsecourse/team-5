import { Component, type ErrorInfo, type ReactNode } from "react"

import { DesignIcon } from "@/components/DesignIcon"
import { Button } from "@/components/ui/button"
import { reportClientError } from "@/lib/error-reporter"

type Props = {
  children: ReactNode
  onReload?: () => void
}

type State = {
  hasError: boolean
}

/**
 * Top-level React error boundary that catches render crashes anywhere in the
 * tree (including outside TanStack Router), reports a sanitized error to the
 * backend, and shows a calm Czech fallback screen following DESIGN.md.
 */
export class AppErrorBoundary extends Component<Props, State> {
  override state: State = { hasError: false }

  static getDerivedStateFromError(): State {
    return { hasError: true }
  }

  override componentDidCatch(error: Error, _errorInfo: ErrorInfo): void {
    void reportClientError(error)
  }

  private handleReload = () => {
    if (this.props.onReload) {
      this.props.onReload()
      return
    }
    window.location.reload()
  }

  override render() {
    if (!this.state.hasError) {
      return this.props.children
    }

    return (
      <div className="flex min-h-svh items-center justify-center bg-background px-gutter py-6 text-foreground">
        <main className="mx-auto w-full max-w-md">
          <section className="flex flex-col items-center gap-3.5 rounded-hero border border-border bg-card p-6 text-center text-card-foreground">
            <span className="rounded-full bg-secondary px-3 py-1.5 text-xs font-extrabold text-secondary-foreground">
              NEOČEKÁVANÁ CHYBA
            </span>
            <span className="flex size-24 items-center justify-center rounded-full bg-danger-surface">
              <span className="flex size-15 items-center justify-center rounded-full bg-destructive text-destructive-foreground">
                <DesignIcon name="auth-222-835-IconCloudOff" />
              </span>
            </span>
            <h1 className="text-brand font-extrabold tracking-tight text-foreground">
              Něco se pokazilo
            </h1>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Chybu jsme automaticky zaznamenali. Zkus stránku obnovit a pokračovat.
            </p>
            <div className="flex w-full flex-col gap-2.5">
              <Button
                size="lg"
                onClick={this.handleReload}
              >
                <DesignIcon name="auth-222-835-IconRefresh" />
                Obnovit stránku
              </Button>
            </div>
          </section>
        </main>
      </div>
    )
  }
}
