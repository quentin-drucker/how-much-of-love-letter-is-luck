import { defineConfig } from 'vite';
const pages = ['index', 'play', 'assess', 'results', 'credits'];
export default defineConfig({ base: './', build: { target: 'esnext', chunkSizeWarningLimit: 900, rollupOptions: { input: pages.map(p => `${p}.html`) } } });
