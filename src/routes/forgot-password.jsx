import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/forgot-password')({ component: ForgotPassword })

function ForgotPassword() {
  return <h1 className="text-2xl font-semibold">Forgot password</h1>
}
