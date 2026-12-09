import { configDefaults, defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  test: {
    environment: "jsdom",
    include: ["**/*.test.ts", "**/*.test.tsx"],
    // Cada worktree em `.claude/worktrees` é uma cópia inteira do repositório:
    // sem isto, o checkout principal rodaria os testes de todas elas.
    exclude: [...configDefaults.exclude, ".claude/**", ".agents/**"],
  },
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "."),
    },
  },
});
