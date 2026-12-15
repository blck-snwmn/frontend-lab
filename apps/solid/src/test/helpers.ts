import { render } from "@solidjs/web";
import type { JSX } from "@solidjs/web";
import { afterEach } from "vitest";
import { page } from "vitest/browser";

const mounted: Array<{ dispose: () => void; container: HTMLElement }> = [];

afterEach(() => {
  for (const { dispose, container } of mounted.splice(0)) {
    dispose();
    container.remove();
  }
});

// Solid 2.0 向けのブラウザ用描画ヘルパー（vitest-browser-solid など）は Solid 1.x と
// Vitest 4 までしか対応していないので、@solidjs/web の render で直接描画する。
// 返すのは描画先に絞った Vitest のロケーター。
export function mount(code: () => JSX.Element) {
  const container = document.createElement("div");
  document.body.append(container);
  mounted.push({ dispose: render(code, container), container });
  return page.elementLocator(container);
}

export type Deferred<T> = {
  promise: Promise<T>;
  resolve: (value: T) => void;
};

export function deferred<T>(): Deferred<T> {
  let resolve: (value: T) => void = () => {};
  const promise = new Promise<T>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}
