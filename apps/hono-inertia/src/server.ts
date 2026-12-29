import { inertia } from "@hono/inertia";
import { Hono } from "hono";
import { rootView } from "./root-view";

const port = Number(process.env.PORT ?? 3002);
const app = new Hono();
let savedMessage = "Nothing has been saved yet.";
let updateCount = 0;
let updatedAt: string | null = null;

app.use(inertia({ version: "1", rootView }));

app.get("/assets/*", async (c) => {
  const assetPath = c.req.path.replace(/^\/assets\//, "");
  const file = Bun.file(`dist/client/assets/${assetPath}`);

  if (!(await file.exists())) {
    return c.notFound();
  }

  return new Response(file);
});

app
  .get("/", (c) =>
    c.render("Home", {
      title: "Hono + Inertia",
      message: "A minimal sample of a Hono server on Bun that returns Inertia pages.",
    }),
  )
  .get("/message", (c) =>
    c.render("Message", {
      title: "Message",
      message: savedMessage,
      updateCount,
      updatedAt,
    }),
  )
  .post("/message", async (c) => {
    const contentType = c.req.header("Content-Type") ?? "";
    const body = contentType.includes("application/json")
      ? await c.req.json<{ message?: unknown }>()
      : await c.req.parseBody();
    const nextMessage = body.message;

    if (typeof nextMessage === "string" && nextMessage.trim()) {
      savedMessage = nextMessage.trim();
      updateCount += 1;
      updatedAt = new Date().toISOString();
    }

    return c.redirect("/message", 303);
  })
  .get("/about", (c) =>
    c.render("About", {
      title: "About",
      stack: ["Bun", "Hono", "Inertia.js", "React", "Vite"],
    }),
  );

const server = Bun.serve({
  fetch: app.fetch,
  port,
});

console.log(`Server running at http://127.0.0.1:${server.port}`);
