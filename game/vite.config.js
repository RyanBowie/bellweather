import { defineConfig } from 'vite';
// Builds the story into play/, the folder the website serves.
export default defineConfig({ base: './', build: { outDir: '../play', emptyOutDir: true, assetsInlineLimit: 0, chunkSizeWarningLimit: 1200 } });
