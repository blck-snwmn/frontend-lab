import { For, createSignal, untrack, useContext } from "solid-js";
import { dynamic } from "@solidjs/web";
import type { Bookmark } from "../api.ts";
import { PrefsContext } from "../prefs.ts";
import { Button } from "../ui/Button.tsx";
import { autofocus } from "../ui/autofocus.ts";
import { BookmarksContext, isTempId } from "./state.ts";

type BodyProps = {
  bookmark: Bookmark;
  startEditing: () => void;
  stopEditing: () => void;
  askToDelete: () => void;
};

function RowView(props: BodyProps) {
  return (
    <>
      <div class="row-main">
        <a href={props.bookmark.url} target="_blank" rel="noreferrer">
          {props.bookmark.title}
        </a>
        <span class="row-url">{props.bookmark.url}</span>
        <ul class="row-tags">
          <For each={props.bookmark.tags}>{(tag) => <li>#{tag}</li>}</For>
        </ul>
      </div>
      <div class="row-actions">
        <Button
          variant="ghost"
          disabled={isTempId(props.bookmark.id)}
          onClick={() => props.startEditing()}
        >
          Edit
        </Button>
        <Button
          variant="ghost"
          disabled={isTempId(props.bookmark.id)}
          onClick={() => props.askToDelete()}
        >
          Delete
        </Button>
      </div>
    </>
  );
}

function RowEditor(props: BodyProps) {
  const state = useContext(BookmarksContext);
  // The list reloads every 30 seconds. Seeding the draft with untrack() reads
  // the title once, when editing starts, so a reload never overwrites what
  // the user is typing.
  const [draft, setDraft] = createSignal(untrack(() => props.bookmark.title));

  const commit = (event: SubmitEvent) => {
    event.preventDefault();
    const next = draft().trim();
    if (next !== "" && next !== props.bookmark.title) {
      void state.rename(props.bookmark.id, next);
    }
    props.stopEditing();
  };

  return (
    <form class="row-editor" aria-label="Edit title" onSubmit={commit}>
      <input
        ref={autofocus()}
        name="title"
        value={draft()}
        onInput={(e) => setDraft(e.currentTarget.value)}
      />
      <Button variant="primary" type="submit">
        Save
      </Button>
      <Button onClick={() => props.stopEditing()}>Cancel</Button>
    </form>
  );
}

export function BookmarkRow(props: { bookmark: Bookmark; onDelete: (bookmark: Bookmark) => void }) {
  const state = useContext(BookmarksContext);
  const [prefs] = useContext(PrefsContext);
  const [editing, setEditing] = createSignal(false);

  // One row component, two bodies. dynamic() swaps the component when
  // `editing()` flips.
  const Body = dynamic(() => (editing() ? RowEditor : RowView));

  return (
    <li
      data-id={props.bookmark.id}
      aria-selected={state.selection[props.bookmark.id] === true ? "true" : "false"}
      class={[
        "row",
        {
          selected: state.selection[props.bookmark.id] === true,
          pending: isTempId(props.bookmark.id),
          compact: prefs.density === "compact",
        },
      ]}
      onClick={() => state.select(props.bookmark.id)}
    >
      <Body
        bookmark={props.bookmark}
        startEditing={() => setEditing(true)}
        stopEditing={() => setEditing(false)}
        askToDelete={() => props.onDelete(props.bookmark)}
      />
    </li>
  );
}
