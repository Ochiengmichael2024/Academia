import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/mfa')({ component: Mfa })

function Mfa() {
  return <h1 className="text-2xl font-semibold">Verify your sign-in</h1>
}
