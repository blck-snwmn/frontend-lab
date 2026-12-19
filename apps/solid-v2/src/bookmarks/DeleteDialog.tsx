import { Portal } from "@solidjs/web";
import type { Bookmark } from "../api.ts";
import { Button } from "../ui/Button.tsx";
import { autofocus } from "../ui/autofocus.ts";

/**
 * Confirmation dialog. Portal renders it into document.body, outside the
 * list's markup, so the list's layout and overflow do not clip it.
 */
export function DeleteDialog(props: {
  bookmark: Bookmark;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <Portal>
      <div class="backdrop">
        <div class="dialog" role="dialog" aria-modal="true" aria-labelledby="delete-title">
          <h2 id="delete-title">Delete this bookmark?</h2>
          <p>{props.bookmark.title}</p>
          <div class="form-actions">
            <Button variant="danger" onClick={() => props.onConfirm()}>
              Delete
            </Button>
            <Button ref={autofocus()} onClick={() => props.onCancel()}>
              Cancel
            </Button>
          </div>
        </div>
      </div>
    </Portal>
  );
}
