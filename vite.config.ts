import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return;
          if (id.includes('/three/')) return 'three-core';
          if (
            id.includes('@react-three') ||
            id.includes('/postprocessing/') ||
            id.includes('three-stdlib') ||
            id.includes('troika')
          ) {
            return 'r3f-vendor';
          }
          if (id.includes('/gsap/')) return 'gsap-vendor';
          if (id.includes('/react/') || id.includes('/react-dom/')) return 'react-vendor';
        },
      },
    },
  },
  server: {
    host: true,
    proxy: { "/api/wishes": "http://127.0.0.1:8787" },
    fs: { deny: [".env", ".env.*", "*.{crt,pem}", "**/.git/**", "**/*.sqlite*"] },
    port: 5174,
  },
});
