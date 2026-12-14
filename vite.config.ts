// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";
import { mcpPlugin } from "@lovable.dev/mcp-js/stacks/tanstack/vite";

export default defineConfig({
  tanstackStart: {
    // Hospedagem estática (Hostinger): gera um shell SPA e pré-renderiza as páginas públicas.
    // O shell usa um caminho próprio para não colidir com a página "/" pré-renderizada.
    spa: { enabled: true, maskPath: "/?spa-shell", prerender: { outputPath: "/app-shell" } },
    prerender: { enabled: true, crawlLinks: false, autoStaticPathsDiscovery: false },
    pages: [{ path: "/" }, { path: "/sobre" }],
  },
  nitro: false,
  // Pre-bundle the PDF reader so the first edital import doesn't trigger a full page reload in dev.
  vite: { plugins: [mcpPlugin()], optimizeDeps: { include: ["pdfjs-dist"] } },
});
