import {
  Errored,
  Loading,
  Show,
  createDeferred,
  createSignal,
  flush,
  isPending,
  useContext,
} from "solid-js";
import { api } from "../api.ts";
import { Button } from "../ui/Button.tsx";
import { autofocus } from "../ui/autofocus.ts";
import { BookmarksContext, nextTempId } from "./state.ts";

export function parseTags(text: string): string[] {
  return [
    ...new Set(
      text
        .split(",")
        .map((t) => t.trim().toLowerCase())
        .filter((t) => t !== ""),
    ),
  ];
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export function AddForm(props: { onClose: () => void }) {
  const state = useContext(BookmarksContext);

  // Form inputs keep a draft while the user types (onInput) and commit it
  // later. The URL is committed on `change` (blur or Enter), and only the
  // committed URL is sent to the title lookup.
  const [url, setUrl] = createSignal("");
  const [lookupUrl, setLookupUrl] = createSignal("");
  const [title, setTitle] = createSignal("");
  const [tags, setTags] = createSignal("");
  const [error, setError] = createSignal<string | null>(null);

  // The title lookup for the committed URL. After its first answer, a new
  // lookup keeps the previous title on screen instead of blanking it;
  // isPending() reports that a new answer is on its way.
  const suggestion = createDeferred(() => {
    const target = lookupUrl();
    return target === "" ? null : api.lookupTitle(target);
  });

  const onSubmit = (event: SubmitEvent) => {
    event.preventDefault();
    setError(null);
    const tempId = nextTempId();
    state.save({ url: url(), title: title(), tags: parseTags(tags()) }, tempId).then(
      () => {
        setUrl("");
        setLookupUrl("");
        setTitle("");
        setTags("");
      },
      (reason: unknown) => setError(messageOf(reason)),
    );
    // The action has already written its optimistic row. flush() applies it
    // to the DOM now, so the new row can be scrolled into view right away.
    flush();
    document.querySelector(`[data-id="${tempId}"]`)?.scrollIntoView({ block: "nearest" });
  };

  return (
    <form class="add-form" aria-label="Add bookmark" onSubmit={onSubmit}>
      <label>
        URL
        <input
          ref={autofocus()}
          name="url"
          type="url"
          required
          placeholder="https://docs.solidjs.com"
          value={url()}
          onInput={(e) => setUrl(e.currentTarget.value)}
          onChange={() => setLookupUrl(url().trim())}
        />
      </label>

      <Errored
        fallback={(err, reset) => (
          <p class="lookup lookup-error" role="alert">
            {messageOf(err())}
            <Button variant="ghost" onClick={reset}>
              Retry
            </Button>
          </p>
        )}
      >
        <Loading fallback={<p class="lookup muted">Looking up the title…</p>}>
          <Show when={suggestion()}>
            {(found) => (
              <p class={["lookup", { stale: isPending(() => suggestion()) }]}>
                Suggested title: <strong>{found()}</strong>
                <Show when={isPending(() => suggestion())}>
                  <span class="muted"> (checking {lookupUrl()})</span>
                </Show>
                <Button variant="ghost" onClick={() => setTitle(found())}>
                  Use this title
                </Button>
              </p>
            )}
          </Show>
        </Loading>
      </Errored>

      <label>
        Title
        <input
          name="title"
          required
          value={title()}
          onInput={(e) => setTitle(e.currentTarget.value)}
        />
      </label>
      <label>
        Tags
        <input
          name="tags"
          placeholder="solid, docs"
          value={tags()}
          onInput={(e) => setTags(e.currentTarget.value)}
        />
      </label>

      <Show when={error()}>
        {(message) => (
          <p class="form-error" role="alert">
            {message()}
          </p>
        )}
      </Show>

      <div class="form-actions">
        <Button variant="primary" type="submit" disabled={state.saving()}>
          {state.saving() ? "Saving…" : "Save"}
        </Button>
        <Button onClick={() => props.onClose()}>Close</Button>
      </div>
    </form>
  );
}
