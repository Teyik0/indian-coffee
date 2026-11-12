import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { vercel } from "@teyik0/furin/adapters/vercel";
import { defineConfig } from "@teyik0/furin/config";
import tailwind from "bun-plugin-tailwind";

const betterAuthInstrumentation = fileURLToPath(
  new URL(
    "./pure.index.mjs",
    import.meta.resolve("@better-auth/core/instrumentation")
  )
);
const betterAuthInstrumentationImport = /^@better-auth\/core\/instrumentation$/;

const betterAuthInstrumentationPlugin: Bun.BunPlugin = {
  name: "better-auth-production-instrumentation",
  setup(build) {
    build.onResolve({ filter: betterAuthInstrumentationImport }, () => ({
      path: join(dirname(betterAuthInstrumentation), "pure.index.mjs"),
    }));
  },
};

export default defineConfig({
  apps: [
    { pagesDir: "./src/pages", style: "nextjs" },
    { pagesDir: "./src/admin", prefix: "/admin", style: "nextjs" },
  ],
  plugins: [
    { ...tailwind, buildOnly: true },
    { ...betterAuthInstrumentationPlugin, buildOnly: true },
  ],
  targets: [vercel({ regions: ["fra1"] })],
});
