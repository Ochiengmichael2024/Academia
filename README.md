# Academic Resource Hub

React, Vite, TanStack Router, Tailwind CSS and Base44.

## Run
Needs Node 20.19+ or 22.12+.

    npm install
    npm run dev

Click "Sign in (demo)" at /login.

## Not production ready
- Auth is a localStorage flag, and /admin has no role check.
- The handlers in src/routes/api/public-routes need a server host. Vite does not serve them.
- Base44 data calls and STK push are stubs.
