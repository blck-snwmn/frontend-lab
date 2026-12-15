import { render } from "@solidjs/web";
import type { JSX } from "@solidjs/web";
import { afterEach } from "vitest";
import { page } from "vitest/browser";

const mounted: Array<{ dispose: () => void; container: HTMLElement }> = [];
let mountCount = 0;

afterEach(() => {
  for (const { dispose, container } of mounted.splice(0)) {
    dispose();
    container.remove();
  }
});

// Solid 2.0 向けのブラウザ用描画ヘルパー（vitest-browser-solid など）は Solid 1.x と
// Vitest 4 までしか対応していないので、@solidjs/web の render で直接描画する。
// 返すのは描画先に絞った Vitest のロケーター。page.elementLocator は描画時点の
// 文字列で要素を探すロケーターになり、画面が変わると見つからなくなるので、
// 描画先に testid を付けてそれで絞る。
export function mount(code: () => JSX.Element) {
  mountCount += 1;
  const testId = `mount-root-${mountCount}`;
  const container = document.createElement("div");
  container.dataset.testid = testId;
  document.body.append(container);
  mounted.push({ dispose: render(code, container), container });
  return page.getByTestId(testId);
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
