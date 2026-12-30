import { afterEach, beforeAll, expect, test, vi } from "vitest";
import { page } from "vitest/browser";

// The tests load the real entry point, so a broken stylesheet or a failing
// first render shows up here the same way it would in the browser.

const errors: unknown[] = [];

beforeAll(async () => {
  window.addEventListener("error", (event) => errors.push(event.error ?? event.message));
  window.addEventListener("unhandledrejection", (event) => errors.push(event.reason));
  vi.spyOn(console, "error").mockImplementation((...args) => errors.push(args));

  const root = document.createElement("div");
  root.id = "root";
  document.body.append(root);
  await import("./main.tsx");
});

afterEach(() => {
  expect(errors).toEqual([]);
});

// Resolves with the canvas pixels as they are right after the app has drawn a
// frame. A WebGL canvas is cleared once the frame is shown, so it has to be
// read inside an animation frame callback that runs after the app's own.
function readPixels(canvas: HTMLCanvasElement): Promise<Uint8ClampedArray> {
  return new Promise((resolve, reject) => {
    requestAnimationFrame(() => {
      const copy = document.createElement("canvas");
      copy.width = canvas.width;
      copy.height = canvas.height;
      const context = copy.getContext("2d");
      if (!context) {
        reject(new Error("No 2D context"));
        return;
      }
      context.drawImage(canvas, 0, 0);
      resolve(context.getImageData(0, 0, copy.width, copy.height).data);
    });
  });
}

function differs(a: Uint8ClampedArray, b: Uint8ClampedArray): boolean {
  return a.length !== b.length || a.some((value, index) => value !== b[index]);
}

async function expectAnimatedCanvas(canvas: HTMLCanvasElement | null) {
  if (!canvas) throw new Error("The canvas is not in the page");
  expect(canvas.width).toBeGreaterThan(0);
  expect(canvas.height).toBeGreaterThan(0);

  // Something is drawn: not every pixel is transparent.
  await expect.poll(async () => (await readPixels(canvas)).some((value) => value > 0)).toBe(true);
  // It keeps moving: a later frame is different from this one.
  const first = await readPixels(canvas);
  await expect.poll(async () => differs(first, await readPixels(canvas))).toBe(true);
}

test("shows the page", async () => {
  await expect
    .element(page.getByRole("heading", { level: 1, name: "React Bits Demo" }))
    .toBeVisible();
  for (const name of [
    "Text Animations",
    "Animations & Interactions",
    "Components",
    "Backgrounds",
  ]) {
    await expect.element(page.getByRole("heading", { level: 2, name, exact: true })).toBeVisible();
  }
  await expect.element(page.getByText("Shimmering Text Effect")).toBeVisible();
});

test("applies the stylesheet", async () => {
  const heading = page.getByRole("heading", { level: 1, name: "React Bits Demo" });
  await expect.element(heading).toBeVisible();
  // From src/index.css itself.
  expect(getComputedStyle(document.body).backgroundColor).toBe("rgb(10, 10, 10)");
  // From Tailwind utilities (text-4xl font-bold) generated for App.tsx.
  const style = getComputedStyle(heading.element());
  expect(style.fontSize).toBe("36px");
  expect(style.fontWeight).toBe("700");
});

test("starts drawing the Squares background", async () => {
  await expect.element(page.getByText(/^Squares - /)).toBeVisible();
  // Squares renders a <canvas> with these classes; Particles adds a bare one.
  await expectAnimatedCanvas(document.querySelector<HTMLCanvasElement>("canvas.w-full"));
});

test("starts drawing the Particles background", async () => {
  await expect.element(page.getByText(/^Particles - /)).toBeVisible();
  await expectAnimatedCanvas(document.querySelector<HTMLCanvasElement>("canvas:not([class])"));
});
