# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Build & Development Commands

```bash
# Install dependencies
bun install

# Development (all apps)
bun run dev

# Development (single app)
bun run dev --filter=@frontend-lab/vega
bun run dev --filter=@frontend-lab/react-bits

# Build
bun run build                        # all workspaces
bun run build --filter=@frontend-lab/lyra  # single app

# Test (vitest; every app with a "test" script runs in CI)
bun run test                         # all workspaces
bun run test --filter=@frontend-lab/solid  # single app

# Linting (oxlint only - ESLint is forbidden)
bun run lint                # all workspaces
bun run lint -- --fix       # auto-fix

# Formatting (oxfmt only - Prettier is forbidden)
bun run fmt                 # format all
bun run fmt:check           # check only
```

## Architecture

**Monorepo**: Turborepo + Bun workspaces

```
apps/
├── shadcn/          # shadcn/ui Visual Styles demos (Base UI)
│   ├── vega/        # Neutral (default) - rounded-md, h-9
│   ├── nova/        # Modern - rounded-lg, h-8
│   ├── maia/        # Friendly - pill shapes (rounded-4xl)
│   ├── lyra/        # Brutalist - sharp corners (rounded-none)
│   └── mira/        # Compact - smaller (h-7, text-xs)
├── react-bits/      # Animated components (Motion, OGL)
└── solid/           # Solid 2.0 (async memos, createResource replacement, dev diagnostics)
```

**Tech stack per app**: React 19 + Vite + Tailwind CSS 4 (apps/solid uses Solid 2.0 instead of React)

## Testing

- Each app that has tests defines a `test` script (`vitest run`); `turbo run test` runs them all and CI runs `bun run test` after Build.
- Tests run in Vitest browser mode with the `@vitest/browser-playwright` provider (headless Chromium), not jsdom. They render in a real browser served by the Vite dev server; built output is not tested. (apps/tanstack-start has no tests yet and is not set up for browser mode.)
- Install the browser once before running tests locally: `bunx playwright install chromium-headless-shell` in the app directory (CI adds `--with-deps`).
- Tests live next to the code as `*.test.ts` / `*.test.tsx`. A `console.error` during a test fails it, and unhandled errors fail the run.
- Tests should pin behavior that a library update could break, so Renovate PRs can be judged by CI.
- apps/solid renders with `render` from `@solidjs/web` and queries with Vitest's `page` locators (`vitest/browser`); Solid 2.0 has no browser render helper yet (`vitest-browser-solid` supports Solid 1.x only).

## Linter/Formatter Rules

| Tool     | Status    |
| -------- | --------- |
| oxlint   | Required  |
| oxfmt    | Required  |
| eslint   | FORBIDDEN |
| prettier | FORBIDDEN |

Linting uses the root Oxlint configuration with `typeAware` and `typeCheck` enabled, plus
`--deny-warnings` (all warnings are errors).

## Verification Checklist

Before committing, ensure:

1. `bun run build` passes
2. `bun run lint` passes
3. `bun run fmt:check` passes
4. `bun run test` passes
5. Dev server works in browser
