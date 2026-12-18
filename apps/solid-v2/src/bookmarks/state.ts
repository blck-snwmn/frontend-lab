import {
  action,
  affects,
  createContext,
  createMemo,
  createOptimistic,
  createOptimisticStore,
  createProjection,
  createSignal,
  reconcile,
  refresh,
} from "solid-js";
import { api, normalizeUrl } from "../api.ts";
import type { Bookmark, NewBookmark, SortKey } from "../api.ts";

/**
 * Creates the bookmark state for one bookmarks screen. It is called inside a
 * component and handed down through `BookmarksContext`, so the state lives and
 * dies with the screen instead of sitting in module scope.
 */
export function createBookmarks() {
  const [sort, setSort] = createSignal<SortKey>("newest");

  // Async is just a memo that returns a Promise. Reading `list()` before the
  // first answer suspends to the nearest <Loading>. A new `sort()` starts a
  // new request; the old list stays on screen until it lands.
  const list = createMemo(() => api.listBookmarks(sort()));

  // The tag sidebar has its own request.
  const tags = createMemo(() => api.listTags());

  // What the screen renders: the server list, plus guesses written by the
  // actions below while they run. Guesses revert when the action settles.
  // `reconcile` keeps the same row objects for ids that are still there, so a
  // reload updates rows in place instead of rebuilding them.
  const [bookmarks, setBookmarks] = createOptimisticStore<Bookmark[]>(
    (draft) => reconcile(list(), "id")(draft),
    [],
  );

  // A "saving…" flag for the add form. It is an optimistic value too, so it
  // goes back to `false` by itself when the save action settles.
  const [saving, setSaving] = createOptimistic(false);

  // Row selection. A projection updates only the entries that change, so
  // selecting another row re-renders the old and the new row, not the list.
  const [selectedId, setSelectedId] = createSignal<string | null>(null);
  let previouslySelected: string | null = null;
  const selection = createProjection<Record<string, boolean>>((draft) => {
    const id = selectedId();
    if (previouslySelected !== null) draft[previouslySelected] = false;
    if (id !== null) draft[id] = true;
    previouslySelected = id;
  }, {});

  const save = action(function* (input: NewBookmark, tempId: string) {
    setSaving(true);
    setBookmarks((draft) => {
      draft.unshift({
        id: tempId,
        url: normalizeUrl(input.url),
        title: input.title,
        tags: input.tags,
        createdAt: Date.now(),
      });
    });
    // The tag counts will change too, but there is nothing to show for them
    // yet, so mark them as pending instead.
    affects(tags);
    yield api.addBookmark(input);
    void refresh(list);
    void refresh(tags);
  });

  const rename = action(function* (id: string, title: string) {
    setBookmarks((draft) => {
      const target = draft.find((b) => b.id === id);
      if (target) target.title = title;
    });
    yield api.renameBookmark(id, title);
    void refresh(list);
  });

  const remove = action(function* (id: string) {
    setBookmarks((draft) => draft.filter((b) => b.id !== id));
    affects(tags);
    yield api.removeBookmark(id);
    void refresh(list);
    void refresh(tags);
  });

  /** Reloads quietly: the current list stays on screen, nothing reads as pending. */
  const reload = () => {
    void refresh(list);
    void refresh(tags);
  };

  return {
    sort,
    setSort,
    list,
    tags,
    bookmarks,
    saving,
    selection,
    select: setSelectedId,
    save,
    rename,
    remove,
    reload,
  };
}

export type BookmarksState = ReturnType<typeof createBookmarks>;

export const BookmarksContext = createContext<BookmarksState>();

let tempCounter = 0;

/** Id for a row that is shown before the fake API has saved it. */
export function nextTempId(): string {
  tempCounter += 1;
  return `pending-${tempCounter}`;
}

export function isTempId(id: string): boolean {
  return id.startsWith("pending-");
}
