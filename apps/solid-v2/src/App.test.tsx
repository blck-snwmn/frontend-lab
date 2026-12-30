import { render } from "@solidjs/web";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { App } from "./App.tsx";
import { CHANNEL_NAME, SEED_BOOKMARKS, STORAGE_KEY, api, setFakeDelay } from "./api.ts";
import type { Bookmark, ChangeMessage } from "./api.ts";
import { RELOAD_INTERVAL_MS } from "./bookmarks/BookmarksPage.tsx";

let dispose: (() => void) | undefined;
let host: HTMLDivElement;

function mount() {
  host = document.createElement("div");
  document.body.append(host);
  dispose = render(() => <App />, host);
}

function rowElements(): HTMLElement[] {
  return [...host.querySelectorAll<HTMLElement>(".rows > li[data-id]")];
}

function rowTitles(): string[] {
  return rowElements().map((li) => li.querySelector("a")?.textContent ?? "");
}

function rowById(id: string): HTMLElement | null {
  return host.querySelector<HTMLElement>(`li[data-id="${id}"]`);
}

async function waitForRows(count: number) {
  await expect.poll(() => rowElements().length).toBe(count);
}

function storedBookmarks(): Bookmark[] {
  const raw = localStorage.getItem(STORAGE_KEY);
  const parsed: unknown = raw === null ? [] : JSON.parse(raw);
  return Array.isArray(parsed) ? parsed : [];
}

async function openAddForm() {
  await userEvent.click(page.getByRole("button", { name: "Add bookmark" }));
  return page.getByRole("form", { name: "Add bookmark" });
}

async function lookUp(url: string) {
  const form = page.getByRole("form", { name: "Add bookmark" });
  await userEvent.fill(form.getByRole("textbox", { name: "URL" }), url);
  // Blurring the field fires `change`, which commits the URL for lookup.
  await userEvent.click(form.getByRole("textbox", { name: "Title" }));
}

// The API functions as they are without a spy.
const realApi = { ...api };

let dropHeldAnswer: (() => void) | undefined;

// Lets a test keep the fake API from answering until it has checked the screen
// in between. The fake delay alone is not enough: on a busy machine one click
// can take longer than the whole delay, and that screen is gone by then.
function holdAnswer() {
  let release = () => {};
  const released = new Promise<void>((resolve, reject) => {
    release = resolve;
    dropHeldAnswer = () => reject(new Error("The test ended before the answer was released"));
  });
  // afterEach() may drop the answer when no call is waiting for it.
  released.catch(() => {});
  return { released, release };
}

beforeEach(() => {
  localStorage.clear();
  setFakeDelay(40);
});

afterEach(() => {
  dispose?.();
  dispose = undefined;
  host.remove();
  // A test that failed before release() leaves a call waiting. Make it fail, so
  // that it cannot write to localStorage during the next test.
  dropHeldAnswer?.();
  dropHeldAnswer = undefined;
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe("loading the list", () => {
  test("shows skeleton rows first, then the list, then the tags in order", async () => {
    setFakeDelay(100);
    const listTags = vi.spyOn(api, "listTags");
    mount();
    expect(host.querySelectorAll(".row.skeleton")).toHaveLength(4);
    // Tags answer in 100ms and the list in 200ms. Once the tags are in,
    // Reveal still keeps the tag panel on its fallback until the list is shown.
    await listTags.mock.results[0]?.value;
    listTags.mockRestore();
    expect(host.querySelectorAll(".row.skeleton")).toHaveLength(4);
    expect(host.textContent).toContain("Loading tags…");
    expect(host.querySelector(".tag")).toBeNull();

    await waitForRows(3);
    await expect.poll(() => host.querySelectorAll(".tag").length).toBe(3);
    expect(rowTitles()).toEqual(["MDN Web Docs", "Vite", "Solid Docs"]);
  });

  test("puts the number of bookmarks in the tab title", async () => {
    mount();
    await waitForRows(3);
    await expect.poll(() => document.title).toBe("Bookmarks (3)");
  });
});

describe("adding a bookmark", () => {
  test("focuses the URL field and suggests a title for a known URL", async () => {
    mount();
    await waitForRows(3);
    const form = await openAddForm();
    await expect.element(form.getByRole("textbox", { name: "URL" })).toHaveFocus();

    await lookUp("https://vitest.dev");
    await expect.element(form.getByRole("button", { name: "Use this title" })).toBeVisible();
    expect(host.querySelector(".lookup")?.textContent).toContain("Suggested title: Vitest");
    await userEvent.click(form.getByRole("button", { name: "Use this title" }));
    await expect.element(form.getByRole("textbox", { name: "Title" })).toHaveValue("Vitest");
  });

  test("shows the row before the save finishes, then keeps the saved one", async () => {
    mount();
    await waitForRows(3);
    const form = await openAddForm();
    await userEvent.fill(form.getByRole("textbox", { name: "URL" }), "https://vitest.dev");
    await userEvent.fill(form.getByRole("textbox", { name: "Title" }), "Vitest");
    await userEvent.fill(form.getByRole("textbox", { name: "Tags" }), "testing, Tooling");
    const answer = holdAnswer();
    vi.spyOn(api, "addBookmark").mockImplementation(async (input) => {
      await answer.released;
      return realApi.addBookmark(input);
    });
    const scrolled = vi.spyOn(Element.prototype, "scrollIntoView");
    await userEvent.click(form.getByRole("button", { name: "Save" }));

    // flush() puts the optimistic row in the DOM inside the submit handler,
    // so the handler can scroll to it.
    expect(scrolled).toHaveBeenCalledTimes(1);
    const scrolledTo: unknown = scrolled.mock.contexts[0];
    expect(scrolledTo instanceof HTMLElement && scrolledTo.dataset.id).toMatch(/^pending-/);
    scrolled.mockRestore();

    // The optimistic row and the "saving" flag are on screen right away.
    expect(rowElements()[0]?.dataset.id).toMatch(/^pending-/);
    expect(rowElements()[0]?.classList.contains("pending")).toBe(true);
    await expect.element(form.getByRole("button", { name: "Saving…" })).toBeDisabled();
    answer.release();

    await expect.poll(() => rowTitles()).toEqual(["Vitest", "MDN Web Docs", "Vite", "Solid Docs"]);
    await expect.poll(() => rowElements()[0]?.dataset.id ?? "").toMatch(/^b-/);
    await expect.element(form.getByRole("button", { name: "Save" })).toBeEnabled();
    expect(storedBookmarks().map((b) => b.title)).toContain("Vitest");
    await expect.poll(() => host.querySelector(".tags")?.textContent ?? "").toContain("#testing");
    await expect.element(form.getByRole("textbox", { name: "URL" })).toHaveValue("");
  });

  test("takes the row back and shows why when the URL is already saved", async () => {
    mount();
    await waitForRows(3);
    const form = await openAddForm();
    await userEvent.fill(form.getByRole("textbox", { name: "URL" }), "https://vite.dev/");
    await userEvent.fill(form.getByRole("textbox", { name: "Title" }), "Vite again");
    const answer = holdAnswer();
    vi.spyOn(api, "addBookmark").mockImplementation(async (input) => {
      await answer.released;
      return realApi.addBookmark(input);
    });
    await userEvent.click(form.getByRole("button", { name: "Save" }));

    expect(rowTitles()).toContain("Vite again");
    answer.release();
    await expect
      .element(form.getByRole("alert"))
      .toHaveTextContent("https://vite.dev is already saved");
    expect(rowTitles()).toEqual(["MDN Web Docs", "Vite", "Solid Docs"]);
    // The typed values stay so the user can fix them.
    await expect.element(form.getByRole("textbox", { name: "Title" })).toHaveValue("Vite again");
  });

  test("shows the lookup error with a retry button only in the lookup area", async () => {
    mount();
    await waitForRows(3);
    const form = await openAddForm();
    await lookUp("https://example.com/unknown");
    const alert = form.getByRole("alert");
    const alertText = () => host.querySelector('[role="alert"]')?.textContent ?? "";
    await expect.poll(alertText).toContain("Could not get a title for https://example.com/unknown");
    // The rest of the form still works.
    await expect.element(form.getByRole("textbox", { name: "Title" })).toBeEnabled();

    // Retrying asks again; the fake API still does not know the URL.
    await userEvent.click(alert.getByRole("button", { name: "Retry" }));
    await expect.element(alert.getByRole("button", { name: "Retry" })).toBeVisible();
    await expect.poll(alertText).toContain("Could not get a title");

    // A URL the API knows clears the error.
    await lookUp("https://www.solidjs.com");
    await expect.element(form.getByRole("button", { name: "Use this title" })).toBeVisible();
    expect(host.querySelector(".lookup")?.textContent).toContain("Suggested title: Solid");
    await expect.element(form.getByRole("alert")).not.toBeInTheDocument();
  });
});

describe("working with rows", () => {
  test("closes the sort menu at once and keeps the old order until the new one arrives", async () => {
    mount();
    await waitForRows(3);
    const answer = holdAnswer();
    vi.spyOn(api, "listBookmarks").mockImplementation(async (sort) => {
      await answer.released;
      return realApi.listBookmarks(sort);
    });
    await userEvent.click(page.getByRole("button", { name: /^Sort:/ }));
    await userEvent.click(page.getByRole("menuitemradio", { name: "Title A–Z" }));

    await expect.element(page.getByRole("menu")).not.toBeInTheDocument();
    // The menu is already closed while the new list is still loading: the old
    // order is on screen, and the button names the choice that is loading.
    expect(host.textContent).toContain("Updating…");
    expect(rowTitles()).toEqual(["MDN Web Docs", "Vite", "Solid Docs"]);
    expect(host.querySelector('[aria-haspopup="menu"]')?.textContent).toBe("Sort: Title A–Z");
    answer.release();

    await expect.poll(() => rowTitles()).toEqual(["MDN Web Docs", "Solid Docs", "Vite"]);
    await expect.poll(() => host.textContent).not.toContain("Updating…");
  });

  test("marks only the clicked row as selected", async () => {
    mount();
    await waitForRows(3);
    await userEvent.click(page.getByText("vite.dev", { exact: false }).first());
    await expect.poll(() => rowById("seed-2")?.getAttribute("aria-selected")).toBe("true");
    await userEvent.click(page.getByText("https://docs.solidjs.com"));
    await expect.poll(() => rowById("seed-1")?.getAttribute("aria-selected")).toBe("true");
    expect(rowById("seed-2")?.getAttribute("aria-selected")).toBe("false");
  });

  test("switches a row to an editor and saves the new title", async () => {
    mount();
    await waitForRows(3);
    // Rows are newest first, so the second Edit button belongs to "Vite".
    const li = rowById("seed-2");
    await userEvent.click(page.getByRole("button", { name: "Edit" }).nth(1));
    const input = page.getByRole("form", { name: "Edit title" }).getByRole("textbox");
    // The same <li> now holds the editor instead of the link.
    expect(rowById("seed-2")).toBe(li);
    expect(li?.querySelector("form.row-editor")).not.toBeNull();
    await expect.element(input).toHaveFocus();
    await expect.element(input).toHaveValue("Vite");
    await userEvent.fill(input, "Vite (build tool)");
    await userEvent.keyboard("{Enter}");

    await expect.element(page.getByRole("link", { name: "Vite (build tool)" })).toBeVisible();
    expect(li?.querySelector("a")?.textContent).toBe("Vite (build tool)");
    await expect
      .poll(() => storedBookmarks().find((b) => b.id === "seed-2")?.title)
      .toBe("Vite (build tool)");
  });

  test("asks in a dialog outside the list before deleting", async () => {
    mount();
    await waitForRows(3);
    const row = page.getByRole("listitem").filter({ hasText: "https://vite.dev" });
    await userEvent.click(row.getByRole("button", { name: "Delete" }));

    const dialog = page.getByRole("dialog", { name: "Delete this bookmark?" });
    await expect.element(dialog).toBeVisible();
    // Portal puts the dialog in document.body, not inside the app's markup.
    expect(host.querySelector('[role="dialog"]')).toBeNull();
    await expect.element(dialog.getByRole("button", { name: "Cancel" })).toHaveFocus();

    await userEvent.click(dialog.getByRole("button", { name: "Delete" }));
    await expect.element(dialog).not.toBeInTheDocument();
    await expect.poll(() => rowTitles()).toEqual(["MDN Web Docs", "Solid Docs"]);
    expect(storedBookmarks().map((b) => b.id)).not.toContain("seed-2");
  });
});

describe("settings", () => {
  test("loads the settings screen on demand and shares the density with the list", async () => {
    mount();
    await waitForRows(3);
    await userEvent.click(page.getByRole("button", { name: "Settings" }));
    const compact = page.getByRole("radio", { name: "Compact" });
    await expect.element(compact).toBeVisible();
    await userEvent.click(compact);

    await userEvent.click(page.getByRole("button", { name: "Bookmarks" }));
    await waitForRows(3);
    expect(rowElements().every((li) => li.classList.contains("compact"))).toBe(true);
  });
});

describe("keeping the list fresh", () => {
  test("reloads every 30 seconds and keeps the same row elements", async () => {
    vi.useFakeTimers({ toFake: ["setInterval", "clearInterval"] });
    setFakeDelay(0);
    mount();
    await waitForRows(3);
    const viteRow = rowById("seed-2");

    // Another device adds a bookmark straight to storage.
    const added: Bookmark = {
      id: "elsewhere-1",
      url: "https://vitest.dev",
      title: "Vitest",
      tags: [],
      createdAt: Date.UTC(2026, 11, 10),
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...SEED_BOOKMARKS, added]));
    expect(rowElements()).toHaveLength(3);

    await vi.advanceTimersByTimeAsync(RELOAD_INTERVAL_MS);
    await expect.poll(() => rowTitles()[0]).toBe("Vitest");
    expect(rowById("seed-2")).toBe(viteRow);
  });

  test("reloads when another tab changes the list", async () => {
    setFakeDelay(0);
    mount();
    await waitForRows(3);
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(SEED_BOOKMARKS.filter((b) => b.id !== "seed-3")),
    );
    const otherTab = new BroadcastChannel(CHANNEL_NAME);
    otherTab.postMessage({
      kind: "removed",
      id: "seed-3",
      tabId: "other-tab",
    } satisfies ChangeMessage);
    otherTab.close();
    await expect.poll(() => rowTitles()).toEqual(["Vite", "Solid Docs"]);
  });

  test("keeps the text being edited when a reload brings a new title", async () => {
    setFakeDelay(0);
    mount();
    await waitForRows(3);
    await userEvent.click(page.getByRole("button", { name: "Edit" }).nth(1));
    const input = page.getByRole("form", { name: "Edit title" }).getByRole("textbox");
    await userEvent.fill(input, "My draft");

    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(
        SEED_BOOKMARKS.map((b) => (b.id === "seed-2" ? { ...b, title: "Renamed elsewhere" } : b)),
      ),
    );
    const otherTab = new BroadcastChannel(CHANNEL_NAME);
    otherTab.postMessage({
      kind: "renamed",
      id: "seed-2",
      tabId: "other-tab",
    } satisfies ChangeMessage);
    otherTab.close();
    await expect.poll(() => storedBookmarks().length).toBe(3);
    // Wait for the reload to land (the other rows are re-read too).
    await new Promise((resolve) => setTimeout(resolve, 50));

    await expect.element(input).toHaveValue("My draft");
  });
});
