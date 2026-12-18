# solid-v2

A small bookmark list app for trying [Solid](https://www.solidjs.com) 2.0 in the browser.
There is no server: a fake API in `src/api.ts` answers after a short delay and keeps the data
in `localStorage`.

```bash
bun run dev --filter=@frontend-lab/solid-v2   # from the repo root
bun run test --filter=@frontend-lab/solid-v2  # Vitest browser mode (Chromium)
```

The tests need Chromium for Playwright. Install it once with
`bunx playwright install chromium` in this directory.

## What to try

- **Open the list**: rows show skeletons first, then the list, then the tag panel.
- **Add a bookmark**: type a URL and leave the field. Known URLs (for example
  `https://vitest.dev`) get a suggested title; unknown URLs show an error with a Retry button
  in that spot only. Saving shows the row at once; saving a URL that is already in the list
  takes the row back and shows why.
- **Sort**: the menu closes at once, the old order stays until the new one arrives, and the
  button already names the new choice.
- **Edit / Delete**: a row switches to an editor in place; deleting asks in a dialog.
- **Settings**: loaded on demand; the density applies to the list.
- **Two tabs**: a change in one tab reloads the list in the other. The list also reloads
  every 30 seconds.
- **Export JSON**: downloads the current list.

## Where each Solid 2.0 feature is used

| Feature                                                                                                        | File                                                           |
| -------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| `createSignal`, `createStore`                                                                                  | `src/bookmarks/state.ts`, `src/prefs.ts`                       |
| async `createMemo`, `<Loading>`, `<Repeat>`, `<Reveal>`, `<For>`                                               | `src/bookmarks/state.ts`, `src/bookmarks/BookmarksPage.tsx`    |
| `createDeferred`, `isPending`, `<Errored>`                                                                     | `src/bookmarks/AddForm.tsx`                                    |
| `latest`, `onFlush`                                                                                            | `src/bookmarks/SortMenu.tsx`                                   |
| `action`, `createOptimisticStore`, `createOptimistic`, `refresh`, `affects`, `reconcile`                       | `src/bookmarks/state.ts`                                       |
| `flush` (scroll to the new row)                                                                                | `src/bookmarks/AddForm.tsx`                                    |
| form drafts (`onInput` / `onChange`)                                                                           | `src/bookmarks/AddForm.tsx`, `src/bookmarks/BookmarkRow.tsx`   |
| `ref` function, `onSettled`                                                                                    | `src/ui/autofocus.ts`                                          |
| `createProjection` (selected row)                                                                              | `src/bookmarks/state.ts`                                       |
| `dynamic`, `untrack`                                                                                           | `src/bookmarks/BookmarkRow.tsx`                                |
| `children`                                                                                                     | `src/ui/Card.tsx`                                              |
| `merge`, `omit`, `class` arrays and objects                                                                    | `src/ui/Button.tsx`                                            |
| `<Portal>`                                                                                                     | `src/bookmarks/DeleteDialog.tsx`                               |
| `lazy`, `<Switch>` / `<Match>`, `<Show>`                                                                       | `src/App.tsx`                                                  |
| `createContext`, `useContext`                                                                                  | `src/prefs.ts`, `src/App.tsx`, `src/bookmarks/BookmarkRow.tsx` |
| `onSettled` with cleanup (30-second reload), `from` (BroadcastChannel), `createEffect` (tab title), `snapshot` | `src/bookmarks/BookmarksPage.tsx`                              |

`src/App.test.tsx` renders the app and clicks through each of these in Chromium.
