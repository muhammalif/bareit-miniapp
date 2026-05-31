import { defineConfig } from "vitest/config";
import path from "path";

export default defineConfig({
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  oxc: false as any,
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: "./vitest.setup.ts",
    include: ["**/*.test.{ts,tsx}", "**/*.spec.{ts,tsx}"],
    exclude: ["node_modules", "smart-contracts", ".next"],
    server: {
      deps: {
        inline: ["@/app/api/challenges", "@/app/lib/supabase-admin"],
      },
    },
  },
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  esbuild: {
    jsx: "automatic",
    jsxImportSource: "react",
    tsconfigRaw: {
      compilerOptions: {
        jsx: "react-jsx",
      },
    },
  } as any,
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./"),
    },
  },
});
