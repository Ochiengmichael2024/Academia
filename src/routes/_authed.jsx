import { createFileRoute, Outlet, redirect } from '@tanstack/react-router'
import { isSignedIn } from '../lib/utils'

export const Route = createFileRoute('/_authed')({
  beforeLoad: () => {
    if (!isSignedIn()) throw redirect({ to: '/login' })
  },
  component: Outlet,
})
