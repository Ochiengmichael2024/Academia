import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/reset-password')({ component: ResetPassword })

function ResetPassword() {
  return <h1 className="text-2xl font-semibold">Reset password</h1>
}
