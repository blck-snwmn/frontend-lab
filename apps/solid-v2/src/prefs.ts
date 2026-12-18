import { createContext, createStore } from "solid-js";
import type { Store, StoreSetter } from "solid-js";

export type Density = "comfortable" | "compact";

export type Prefs = { density: Density };

export type PrefsContextValue = readonly [prefs: Store<Prefs>, setPrefs: StoreSetter<Prefs>];

// Default-less context: `useContext(PrefsContext)` outside its provider throws
// ContextNotFoundError, so the value is always typed as present and no
// wrapper hook is needed.
export const PrefsContext = createContext<PrefsContextValue>();

/** Creates the screen-wide display preferences. Call it inside a component. */
export function createPrefs(): PrefsContextValue {
  const [prefs, setPrefs] = createStore<Prefs>({ density: "comfortable" });
  return [prefs, setPrefs];
}
