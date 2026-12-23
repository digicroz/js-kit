import { defineConfig } from "tsdown"

export default defineConfig({
  entry: ["src/**/*.ts", "!src/**/*.test.ts", "!src/**/*.spec.ts"],
  format: ["esm", "cjs"],
  platform: "neutral",
  target: "es2020",
  // Keep one output file per source file, matching the paths in "exports"
  unbundle: true,
  // Emit .js and .cjs, the names "exports" uses, instead of .mjs and .cjs
  fixedExtension: false,
  // The type maps would point at src, which isn't published
  dts: { sourcemap: false },
  sourcemap: true,
})
