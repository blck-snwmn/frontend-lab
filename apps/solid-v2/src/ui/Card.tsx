import { Show, children } from "solid-js";
import type { JSX } from "@solidjs/web";

type CardProps = {
  title: string;
  /** Shown when the card receives no content. */
  empty: string;
  children?: JSX.Element;
};

/**
 * A titled panel. `children()` resolves what the parent passed in once, so the
 * card can both check whether anything came and render it, without building
 * the children twice.
 */
export function Card(props: CardProps) {
  const content = children(() => props.children);
  return (
    <section class="card">
      <h2 class="card-title">{props.title}</h2>
      <Show when={content.toArray().length > 0} fallback={<p class="muted">{props.empty}</p>}>
        {content()}
      </Show>
    </section>
  );
}
