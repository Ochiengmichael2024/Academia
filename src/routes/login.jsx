import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { signInDemo } from '../lib/utils'

export const Route = createFileRoute('/login')({ component: Login })

function Login() {
  const navigate = useNavigate()
  const onClick = () => {
    signInDemo()
    navigate({ to: '/' })
  }
  return (
    <button className="rounded bg-blue-700 px-4 py-2 text-white" onClick={onClick}>
      Sign in (demo)
    </button>
  )
}
