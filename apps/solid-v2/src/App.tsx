import { Loading, Match, Switch, createSignal, lazy } from "solid-js";
import BookmarksPage from "./bookmarks/BookmarksPage.tsx";
import { PrefsContext, createPrefs } from "./prefs.ts";

const SettingsPage = lazy(() => import("./settings/SettingsPage.tsx"));

type View = "bookmarks" | "settings";

export function App() {
  const prefs = createPrefs();
  const [view, setView] = createSignal<View>("bookmarks");

  return (
    // The context value is the provider: everything below can read prefs.
    <PrefsContext value={prefs}>
      <header class="app-header">
        <h1>Bookmarks</h1>
        <nav>
          <button
            type="button"
            class={["tab", { current: view() === "bookmarks" }]}
            aria-current={view() === "bookmarks" ? "page" : undefined}
            onClick={() => setView("bookmarks")}
          >
            Bookmarks
          </button>
          <button
            type="button"
            class={["tab", { current: view() === "settings" }]}
            aria-current={view() === "settings" ? "page" : undefined}
            onClick={() => setView("settings")}
          >
            Settings
          </button>
        </nav>
      </header>
      <main class={["app", { compact: prefs[0].density === "compact" }]}>
        <Switch>
          <Match when={view() === "bookmarks"}>
            <BookmarksPage />
          </Match>
          <Match when={view() === "settings"}>
            <Loading fallback={<p class="muted">Loading settings…</p>}>
              <SettingsPage />
            </Loading>
          </Match>
        </Switch>
      </main>
    </PrefsContext>
  );
}
