import { For, OBSERVE, Show, createSignal, onSettled } from "solid-js";

type Finding = { code: string; message: string };

// わざと props を分割代入して、開発ビルドの診断 STRICT_READ_UNTRACKED を出す部品。
function FrozenGreeting({ name }: { name: string }) {
  return <p data-testid="frozen-greeting">こんにちは、{name}</p>;
}

function LiveGreeting(props: { name: string }) {
  return <p data-testid="live-greeting">こんにちは、{props.name}</p>;
}

// (c) 開発時の診断表示:
// OBSERVE.diagnostics を購読し、出た診断のコードと内容を画面に並べる。
// OBSERVE は開発ビルド（と observe ビルド）にだけあり、本番ビルドでは undefined。
export function DiagnosticsDemo() {
  const [findings, setFindings] = createSignal<Finding[]>([]);
  const [showFrozen, setShowFrozen] = createSignal(false);
  const [name, setName] = createSignal("Solid");

  onSettled(() => {
    const unsubscribe = OBSERVE?.diagnostics.subscribe((event) => {
      const finding = { code: event.code, message: event.message };
      // 購読の通知は描画の途中にも来るので、書き込みはその後に回す。
      queueMicrotask(() => setFindings((list) => [...list, finding]));
    });
    return () => unsubscribe?.();
  });

  return (
    <section class="space-y-2 rounded-lg border border-slate-300 p-4">
      <h2 class="text-lg font-semibold">開発時の診断表示</h2>
      <p data-testid="diagnostics-mode" class="text-sm text-slate-600">
        {OBSERVE ? "診断を購読中（開発ビルド）" : "本番ビルドのため診断はありません"}
      </p>
      <div class="flex gap-2">
        <button
          type="button"
          class="rounded bg-slate-800 px-3 py-1 text-white"
          onClick={() => setShowFrozen(true)}
        >
          分割代入した部品を出す
        </button>
        <button
          type="button"
          class="rounded border border-slate-800 px-3 py-1"
          onClick={() => setName((value) => (value === "Solid" ? "Signals" : "Solid"))}
        >
          名前を切り替える
        </button>
      </div>
      <LiveGreeting name={name()} />
      <Show when={showFrozen()}>
        <FrozenGreeting name={name()} />
      </Show>
      <ul data-testid="diagnostics-list" class="list-disc pl-6 text-sm">
        <For each={findings()} fallback={<li>診断はまだありません</li>}>
          {(finding) => (
            <li>
              <code>{finding.code}</code>: {finding.message}
            </li>
          )}
        </For>
      </ul>
    </section>
  );
}
