import { For, useContext } from "solid-js";
import type { Density } from "../prefs.ts";
import { PrefsContext } from "../prefs.ts";
import { Card } from "../ui/Card.tsx";

const DENSITIES: { value: Density; label: string }[] = [
  { value: "comfortable", label: "Comfortable" },
  { value: "compact", label: "Compact" },
];

// This module is loaded with lazy(), so its code is fetched the first time
// the settings screen opens.
export default function SettingsPage() {
  const [prefs, setPrefs] = useContext(PrefsContext);
  return (
    <Card title="Settings" empty="">
      <fieldset class="density">
        <legend>Row density</legend>
        <For each={DENSITIES}>
          {(option) => (
            <label>
              <input
                type="radio"
                name="density"
                value={option.value}
                checked={prefs.density === option.value}
                onChange={() =>
                  setPrefs((draft) => {
                    draft.density = option.value;
                  })
                }
              />
              {option.label}
            </label>
          )}
        </For>
      </fieldset>
    </Card>
  );
}
