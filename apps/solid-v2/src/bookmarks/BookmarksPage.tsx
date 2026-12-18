import {
  For,
  Loading,
  Repeat,
  Reveal,
  Show,
  createEffect,
  createMemo,
  createSignal,
  from,
  isPending,
  onSettled,
  snapshot,
  useContext,
} from "solid-js";
import { subscribeToOtherTabs } from "../api.ts";
import type { Bookmark, ChangeMessage } from "../api.ts";
import { PrefsContext } from "../prefs.ts";
import { Button } from "../ui/Button.tsx";
import { Card } from "../ui/Card.tsx";
import { AddForm } from "./AddForm.tsx";
import { BookmarkRow } from "./BookmarkRow.tsx";
import { DeleteDialog } from "./DeleteDialog.tsx";
import { SortMenu } from "./SortMenu.tsx";
import { BookmarksContext, createBookmarks } from "./state.ts";

export const RELOAD_INTERVAL_MS = 30_000;

/** The list as JSON text. snapshot() turns the store into plain objects. */
export function exportJson(bookmarks: readonly Bookmark[]): string {
  return JSON.stringify(snapshot(bookmarks), null, 2);
}

function download(fileName: string, text: string) {
  const href = URL.createObjectURL(new Blob([text], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = href;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(href);
}

function SkeletonRows() {
  return (
    <ul class="rows" aria-label="Loading bookmarks">
      <Repeat count={4}>{(i) => <li class="row skeleton" data-skeleton={i} />}</Repeat>
    </ul>
  );
}

function BookmarkList(props: { onDelete: (bookmark: Bookmark) => void }) {
  const state = useContext(BookmarksContext);

  // Keep the browser tab title in sync with the number of bookmarks.
  createEffect(
    () => state.bookmarks.length,
    (count) => {
      document.title = `Bookmarks (${count})`;
      return () => {
        document.title = "Bookmarks";
      };
    },
  );

  return (
    <div class={["list", { refreshing: isPending(() => state.list()) }]}>
      <div class="list-toolbar">
        <Show when={isPending(() => state.list())}>
          <span class="muted">Updating…</span>
        </Show>
        <Button
          variant="ghost"
          onClick={() => download("bookmarks.json", exportJson(state.bookmarks))}
        >
          Export JSON
        </Button>
      </div>
      <Card title="Bookmarks" empty="No bookmarks yet.">
        <ul class="rows">
          <For each={state.bookmarks}>
            {(bookmark) => <BookmarkRow bookmark={bookmark} onDelete={props.onDelete} />}
          </For>
        </ul>
      </Card>
    </div>
  );
}

function TagPanel() {
  const state = useContext(BookmarksContext);
  const [prefs] = useContext(PrefsContext);
  return (
    <div
      class={[
        "tags",
        { refreshing: isPending(() => state.tags()), compact: prefs.density === "compact" },
      ]}
    >
      <Card title="Tags" empty="No tags yet.">
        {/* Each reload returns new objects for the same tags, so rows are
            keyed by the tag name; an existing tag keeps its element. */}
        <For each={state.tags()} keyed={(entry) => entry.tag}>
          {(entry) => (
            <span class="tag">
              #{entry().tag} <span class="muted">{entry().count}</span>
            </span>
          )}
        </For>
      </Card>
    </div>
  );
}

export default function BookmarksPage() {
  const state = createBookmarks();
  const [adding, setAdding] = createSignal(false);
  const [toDelete, setToDelete] = createSignal<Bookmark | null>(null);

  // Reload every 30 seconds while this screen is open. onSettled runs once
  // after the first render settles; the returned function runs when the
  // screen goes away, so the timer stops with it.
  onSettled(() => {
    const timer = setInterval(state.reload, RELOAD_INTERVAL_MS);
    return () => clearInterval(timer);
  });

  // Changes made in another tab arrive over a BroadcastChannel. from() turns
  // that subscription into a value this tab can react to.
  const otherTabChange = createMemo(() =>
    from<ChangeMessage | null>((next) => {
      next(null);
      return subscribeToOtherTabs(next);
    }),
  );
  createEffect(
    () => otherTabChange(),
    (message) => {
      if (message !== null) state.reload();
    },
  );

  return (
    <BookmarksContext value={state}>
      <div class="toolbar">
        <Button variant="primary" onClick={() => setAdding(true)} disabled={adding()}>
          Add bookmark
        </Button>
        <SortMenu />
      </div>

      <Show when={adding()}>
        <AddForm onClose={() => setAdding(false)} />
      </Show>

      <div class="layout">
        {/* Reveal shows its Loading boundaries in order: the tag panel waits
            for the list even when the tags answer first. */}
        <Reveal>
          <Loading fallback={<SkeletonRows />}>
            <BookmarkList onDelete={setToDelete} />
          </Loading>
          <Loading fallback={<p class="muted">Loading tags…</p>}>
            <TagPanel />
          </Loading>
        </Reveal>
      </div>

      <Show when={toDelete()}>
        {(bookmark) => (
          <DeleteDialog
            bookmark={bookmark()}
            onConfirm={() => {
              void state.remove(bookmark().id);
              setToDelete(null);
            }}
            onCancel={() => setToDelete(null)}
          />
        )}
      </Show>
    </BookmarksContext>
  );
}
