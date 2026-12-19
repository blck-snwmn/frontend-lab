import { onSettled } from "solid-js";

/**
 * Two-phase directive that focuses an element once it is on the page.
 *
 * Setup runs in the component body (an owned scope), where `onSettled` may be
 * created. The returned ref callback only stores the element: a ref runs
 * before the element is attached, and no reactive primitive may be created
 * inside it. Use it as `<input ref={autofocus()} />`.
 */
export function autofocus() {
  let target: HTMLElement | undefined;
  onSettled(() => {
    target?.focus();
  });
  return (el: HTMLElement) => {
    target = el;
  };
}
