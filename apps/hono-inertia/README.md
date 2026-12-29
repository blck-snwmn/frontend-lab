# hono-inertia

A minimal [Hono](https://hono.dev) + [Inertia.js](https://inertiajs.com) + React + Vite sample
running on Bun. Moved from
[blck-snwmn/hello-inertia](https://github.com/blck-snwmn/hello-inertia).

```bash
bun run dev --filter=@frontend-lab/hono-inertia   # from the repo root
bun run test --filter=@frontend-lab/hono-inertia  # Vitest + Playwright (Chromium)
```

Open <http://127.0.0.1:3002>, the Bun server. In development its pages load the client from the
Vite dev server on port 5273.

To run the production build, run `bun run build` and then `bun run start` in this directory.

## Tests

`src/server.test.ts` builds the client, starts the real server on a free port, and clicks through
the app in Chromium. Inertia swaps pages using what the server sends back, so a mismatch between
`@inertiajs/react`, `@hono/inertia` and `hono` shows up only when both sides run together.

The tests need Chromium for Playwright. Install it once with
`bunx playwright install chromium` in this directory.
