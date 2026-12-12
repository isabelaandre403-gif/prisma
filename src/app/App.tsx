import { RouterProvider } from 'react-router-dom'
import { router } from './router'
import { ToastProvider } from '@/components/feedback/ToastProvider'
import { ConfirmProvider } from '@/components/feedback/ConfirmProvider'
import { DatabaseGate } from './providers/DatabaseGate'
import { ThemeProvider } from './providers/ThemeProvider'
import { PwaUpdates } from './providers/PwaUpdates'

export function App() {
  return (
    <ToastProvider>
      <DatabaseGate>
        <ThemeProvider>
          <ConfirmProvider>
            <PwaUpdates />
            <RouterProvider router={router} />
          </ConfirmProvider>
        </ThemeProvider>
      </DatabaseGate>
    </ToastProvider>
  )
}
