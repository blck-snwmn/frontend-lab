import { afterEach, beforeEach, expect, vi } from "vitest";

// 実ブラウザで動かすので、console.error が出たらそのテストを失敗にする。
// 未処理の例外と未処理の Promise の拒否は、Vitest が拾ってテスト実行を失敗にする。
let consoleError: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  consoleError = vi.spyOn(console, "error");
});

afterEach(() => {
  expect(consoleError).not.toHaveBeenCalled();
  consoleError.mockRestore();
});
