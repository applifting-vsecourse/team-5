import { StrictMode } from "react"
import ReactDOM from "react-dom/client"

import { Providers } from "@/app/Providers"
import { AppErrorBoundary } from "@/components/Error/AppErrorBoundary"
import { installGlobalErrorHandlers } from "@/lib/error-reporter"

installGlobalErrorHandlers()

const rootElement = document.getElementById("root")!

if (!rootElement.innerHTML) {
  ReactDOM.createRoot(rootElement).render(
    <StrictMode>
      <AppErrorBoundary>
        <Providers />
      </AppErrorBoundary>
    </StrictMode>,
  )
}
