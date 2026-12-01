import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import { RouterProvider } from "react-router"

import "./index.css"
import "@/i18n"
import { ThemeProvider } from "@/components/theme-provider.tsx"
import { config } from "@/config"
import { AuthProvider } from "@/features/auth/auth-provider"
import { router } from "@/router"

/**
 * The backend is not ready yet: every /api call is answered by MSW mocks
 * (src/mocks). Set VITE_API_MOCKS=false to hit the real backend instead.
 */
async function enableMocking() {
  if (!config.useMocks) return
  try {
    const { startMocking } = await import("@/mocks/browser")
    await startMocking()
  } catch (error) {
    // Render anyway: API calls will fail and the UI shows its error states.
    console.error("[mocks] API mocks could not be started", error)
  }
}

void enableMocking().then(() => {
  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <ThemeProvider>
        <AuthProvider>
          <RouterProvider router={router} />
        </AuthProvider>
      </ThemeProvider>
    </StrictMode>
  )
})
