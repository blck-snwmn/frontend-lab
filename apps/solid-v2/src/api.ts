// A fake bookmark API that lives in the page. Every call waits a little before
// it answers, like a real network request, and saved data goes to
// localStorage. Writes are announced on a BroadcastChannel so that other tabs
// of the app can reload.

export type Bookmark = {
  id: string;
  url: string;
  title: string;
  tags: string[];
  createdAt: number;
};

export type NewBookmark = Pick<Bookmark, "url" | "title" | "tags">;

export type TagCount = { tag: string; count: number };

export type SortKey = "newest" | "oldest" | "title";

export type ChangeMessage = {
  kind: "added" | "renamed" | "removed";
  id: string;
  /** The tab that made the change. */
  tabId: string;
};

// BroadcastChannel delivers a message to every other channel object with the
// same name, including ones in the same tab, so each message carries the id of
// the tab that sent it.
export const TAB_ID = crypto.randomUUID();

export const STORAGE_KEY = "solid-v2-sample:bookmarks";
export const CHANNEL_NAME = "solid-v2-sample:changes";

// Titles the fake "title lookup" knows about. Any other URL fails, the way a
// real lookup fails for a page it cannot reach.
const KNOWN_TITLES: Record<string, string> = {
  "https://www.solidjs.com": "Solid",
  "https://docs.solidjs.com": "Solid Docs",
  "https://github.com/solidjs/solid": "solidjs/solid on GitHub",
  "https://vite.dev": "Vite",
  "https://vitest.dev": "Vitest",
  "https://developer.mozilla.org": "MDN Web Docs",
};

export const SEED_BOOKMARKS: readonly Bookmark[] = [
  {
    id: "seed-1",
    url: "https://docs.solidjs.com",
    title: "Solid Docs",
    tags: ["solid", "docs"],
    createdAt: Date.UTC(2026, 11, 1),
  },
  {
    id: "seed-2",
    url: "https://vite.dev",
    title: "Vite",
    tags: ["tooling"],
    createdAt: Date.UTC(2026, 11, 2),
  },
  {
    id: "seed-3",
    url: "https://developer.mozilla.org",
    title: "MDN Web Docs",
    tags: ["docs"],
    createdAt: Date.UTC(2026, 11, 3),
  },
];

// Long enough to see loading states, short enough that a save (add + reload,
// 900ms) stays under the 1000ms after which Solid's dev build warns that the
// screen waited too long (LONG_HOLD).
let delayMs = 300;

/** Tests shorten the delay; 0 answers on the next microtask. */
export function setFakeDelay(ms: number) {
  delayMs = ms;
}

function wait(factor = 1): Promise<void> {
  const ms = delayMs * factor;
  if (ms <= 0) return Promise.resolve();
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isBookmark(value: unknown): value is Bookmark {
  if (typeof value !== "object" || value === null) return false;
  return (
    "id" in value &&
    typeof value.id === "string" &&
    "url" in value &&
    typeof value.url === "string" &&
    "title" in value &&
    typeof value.title === "string" &&
    "tags" in value &&
    Array.isArray(value.tags) &&
    "createdAt" in value &&
    typeof value.createdAt === "number"
  );
}

function read(): Bookmark[] {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw === null) return SEED_BOOKMARKS.map((b) => ({ ...b, tags: [...b.tags] }));
  const parsed: unknown = JSON.parse(raw);
  return Array.isArray(parsed) ? parsed.filter(isBookmark) : [];
}

function write(items: Bookmark[], message: Omit<ChangeMessage, "tabId">) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  const channel = new BroadcastChannel(CHANNEL_NAME);
  channel.postMessage({ ...message, tabId: TAB_ID } satisfies ChangeMessage);
  channel.close();
}

export function normalizeUrl(url: string): string {
  return url.trim().replace(/\/+$/, "");
}

function sortBookmarks(items: Bookmark[], sort: SortKey): Bookmark[] {
  const copy = [...items];
  switch (sort) {
    case "newest":
      return copy.sort((a, b) => b.createdAt - a.createdAt);
    case "oldest":
      return copy.sort((a, b) => a.createdAt - b.createdAt);
    case "title":
      return copy.sort((a, b) => a.title.localeCompare(b.title));
  }
}

let nextId = 0;

export const api = {
  async listBookmarks(sort: SortKey): Promise<Bookmark[]> {
    await wait(2);
    return sortBookmarks(read(), sort);
  },

  async listTags(): Promise<TagCount[]> {
    await wait(1);
    const counts = new Map<string, number>();
    for (const bookmark of read()) {
      for (const tag of bookmark.tags) counts.set(tag, (counts.get(tag) ?? 0) + 1);
    }
    return [...counts]
      .map(([tag, count]) => ({ tag, count }))
      .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));
  },

  async lookupTitle(url: string): Promise<string> {
    await wait(1);
    const title = KNOWN_TITLES[normalizeUrl(url)];
    if (title === undefined) throw new Error(`Could not get a title for ${url}`);
    return title;
  },

  async addBookmark(input: NewBookmark): Promise<Bookmark> {
    await wait(1);
    const items = read();
    const url = normalizeUrl(input.url);
    if (items.some((b) => b.url === url)) throw new Error(`${url} is already saved`);
    nextId += 1;
    const bookmark: Bookmark = {
      id: `b-${Date.now()}-${nextId}`,
      url,
      title: input.title.trim(),
      tags: input.tags,
      createdAt: Date.now(),
    };
    write([...items, bookmark], { kind: "added", id: bookmark.id });
    return bookmark;
  },

  async renameBookmark(id: string, title: string): Promise<void> {
    await wait(1);
    const items = read().map((b) => (b.id === id ? { ...b, title: title.trim() } : b));
    write(items, { kind: "renamed", id });
  },

  async removeBookmark(id: string): Promise<void> {
    await wait(1);
    write(
      read().filter((b) => b.id !== id),
      { kind: "removed", id },
    );
  },
};

/** Subscribes to writes made by other tabs. This tab's own writes are skipped. */
export function subscribeToOtherTabs(onMessage: (message: ChangeMessage) => void): () => void {
  const channel = new BroadcastChannel(CHANNEL_NAME);
  channel.onmessage = (event: MessageEvent<ChangeMessage>) => {
    if (event.data.tabId !== TAB_ID) onMessage(event.data);
  };
  return () => channel.close();
}
