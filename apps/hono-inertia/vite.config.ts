import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  build: {
    // The Bun server reads the manifest to find the hashed file names.
    manifest: true,
    outDir: "dist/client",
    rollupOptions: {
      input: "src/app.tsx",
    },
  },
  server: {
    // src/root-view.ts loads the client from this exact port in development.
    port: 5273,
    strictPort: true,
  },
});
