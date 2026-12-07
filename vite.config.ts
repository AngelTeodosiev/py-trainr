import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  // The app is served from https://<user>.github.io/py-trainr/
  base: "/py-trainr/",
  plugins: [react()],
  worker: {
    format: "es",
  },
  test: {
    include: ["src/**/*.test.ts", "scripts/**/*.test.ts"],
    environment: "node",
  },
});
