import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/register')({ component: Register })

function Register() {
  return <h1 className="text-2xl font-semibold">Register</h1>
}
