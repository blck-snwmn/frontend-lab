import { For, Show, createSignal, latest, onFlush, useContext } from "solid-js";
import type { SortKey } from "../api.ts";
import { Button } from "../ui/Button.tsx";
import { BookmarksContext } from "./state.ts";

const OPTIONS: { key: SortKey; label: string }[] = [
  { key: "newest", label: "Newest first" },
  { key: "oldest", label: "Oldest first" },
  { key: "title", label: "Title A–Z" },
];

function labelOf(key: SortKey): string {
  return OPTIONS.find((o) => o.key === key)?.label ?? key;
}

export function SortMenu() {
  const state = useContext(BookmarksContext);
  const [open, setOpen] = createSignal(false);

  const choose = (key: SortKey) => {
    // Changing the sort starts a new list request, and writes made in the
    // same frame wait for that request. Closing the menu in onFlush runs it
    // right after this flush, so the menu closes now instead of when the new
    // list arrives.
    onFlush(() => setOpen(false));
    state.setSort(key);
  };

  return (
    <div class="menu">
      <Button
        aria-haspopup="menu"
        aria-expanded={open() ? "true" : "false"}
        onClick={() => setOpen((v) => !v)}
      >
        {/* latest() shows the choice that is still loading; sort() would show
            the one whose list is on screen. */}
        Sort: {labelOf(latest(() => state.sort()))}
      </Button>
      <Show when={open()}>
        <ul class="menu-list" role="menu">
          <For each={OPTIONS}>
            {(option) => (
              <li role="none">
                <button
                  type="button"
                  role="menuitemradio"
                  aria-checked={state.sort() === option.key ? "true" : "false"}
                  class={["menu-item", { current: state.sort() === option.key }]}
                  onClick={() => choose(option.key)}
                >
                  {option.label}
                </button>
              </li>
            )}
          </For>
        </ul>
      </Show>
    </div>
  );
}
