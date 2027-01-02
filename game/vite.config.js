import { statSync } from 'node:fs';
import { defineConfig } from 'vite';
// Builds the story into play/, the folder the website serves.
const bytes = Object.fromEntries(['engine.js', 'cat.bin', 'carved.bin', 'creatures.bin'].map(name => [name, statSync(new URL('./public/' + name, import.meta.url)).size]));
export default defineConfig({ define: { __GAME_BYTES__: JSON.stringify(bytes) }, base: './', build: { outDir: '../play', emptyOutDir: true, assetsInlineLimit: 0, chunkSizeWarningLimit: 1200 } });
