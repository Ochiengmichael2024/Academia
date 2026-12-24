import { createRootRoute, Link, Outlet } from '@tanstack/react-router'

export const Route = createRootRoute({
  component: () => (
    <div className="mx-auto max-w-4xl p-4">
      <nav className="mb-6 flex flex-wrap gap-4 border-b pb-3">
        <Link to="/">Dashboard</Link>
        <Link to="/materials">Materials</Link>
        <Link to="/saved">Saved</Link>
        <Link to="/lists">Lists</Link>
        <Link to="/profile">Profile</Link>
      </nav>
      <Outlet />
    </div>
  ),
  notFoundComponent: () => <p>Page not found.</p>,
})
