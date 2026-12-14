import { Loading, createMemo, createSignal, isPending, latest } from "solid-js";
import type { UserApi } from "../api";

// (a) 非同期の値をそのまま扱う:
// Promise を返す createMemo がそのまま「値」になり、<Loading> が初回の待ちを受け持つ。
export function AsyncValue(props: { api: UserApi }) {
  const [userId, setUserId] = createSignal(1);
  const user = createMemo(() => props.api.getUser(userId()));

  return (
    <section class="space-y-2 rounded-lg border border-slate-300 p-4">
      <h2 class="text-lg font-semibold">非同期の値をそのまま扱う</h2>
      <p class="text-sm text-slate-600">
        createMemo が Promise を返し、読む側は user() をふつうの値として使う。
      </p>
      <button
        type="button"
        class="rounded bg-slate-800 px-3 py-1 text-white"
        onClick={() => setUserId((id) => id + 1)}
      >
        次のユーザー
      </button>
      <p data-testid="requested-id">要求中の ID: {latest(userId)}</p>
      <Loading fallback={<p data-testid="user-loading">読み込み中…</p>}>
        <p data-testid="user-status">{isPending(() => user()) ? "更新中…" : "最新"}</p>
        <p data-testid="user-name">{user().name}</p>
      </Loading>
    </section>
  );
}
