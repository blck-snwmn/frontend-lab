import { merge, omit } from "solid-js";
import type { JSX } from "@solidjs/web";

type ButtonProps = JSX.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "danger" | "ghost";
};

/**
 * A button with app defaults. `merge` fills in defaults without reading the
 * props once (they stay reactive), and `omit` keeps the props that belong to
 * this component away from the native `<button>`.
 */
export function Button(props: ButtonProps) {
  const withDefaults = merge({ variant: "secondary", type: "button" } as const, props);
  const native = omit(withDefaults, "variant", "class");
  return (
    <button
      {...native}
      class={[
        "btn",
        {
          "btn-primary": withDefaults.variant === "primary",
          "btn-secondary": withDefaults.variant === "secondary",
          "btn-danger": withDefaults.variant === "danger",
          "btn-ghost": withDefaults.variant === "ghost",
        },
        withDefaults.class,
      ]}
    />
  );
}
