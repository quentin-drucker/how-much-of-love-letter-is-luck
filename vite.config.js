import { defineConfig } from 'vite';
const pages = ['index', 'play', 'assess', 'results', 'credits'];

// A dark loading screen on every page, written into the HTML so it is the first thing painted. Each page's script calls pageReady() as its last line.
// If something fails, or 20 seconds pass, it lifts anyway so nobody is locked out. Without JavaScript it never shows.
const loading = {
  name: 'loading-screen',
  transformIndexHtml: () => [
    { tag: 'style', injectTo: 'head-prepend', children: `
html.loading{background:#10142e;overflow:hidden}html.loading body>:not(#loading){visibility:hidden!important}
#loading{position:fixed;inset:0;z-index:2147483647;display:grid;place-content:center;justify-items:center;gap:18px;background:#10142e;color:#f3e6c8;font:18px Georgia,serif;opacity:0;visibility:hidden;transition:opacity .4s,visibility .4s}
html.loading #loading{opacity:1;visibility:visible;transition:none}#loading svg{width:64px;animation:beat 1.3s ease-in-out infinite}@keyframes beat{50%{transform:scale(1.14)}}
@media(prefers-reduced-motion:reduce){#loading svg{animation:none}#loading{transition:none}}` },
    { tag: 'script', injectTo: 'head-prepend', children: `
document.documentElement.classList.add('loading');
{ const lift = () => document.documentElement.classList.remove('loading');
  window.pageReady = () => document.fonts.ready.then(() => requestAnimationFrame(() => requestAnimationFrame(lift)));
  setTimeout(lift, 20000); addEventListener('unhandledrejection', lift); addEventListener('error', e => { if (e.target === window || e.target.tagName === 'SCRIPT') lift(); }, true); }` },
    { tag: 'div', attrs: { id: 'loading', role: 'status' }, injectTo: 'body-prepend', children: '<svg viewBox="0 0 32 29" aria-hidden="true"><path fill="#cf3a3c" stroke="#f3b64a" stroke-width="1.5" d="M16 27C4 18 1.500 13 1.500 8.800A7.300 7.300 0 0 1 16 6.800a7.300 7.300 0 0 1 14.500 2C30.500 13 28 18 16 27z"/></svg>Loading…' },
  ],
};
export default defineConfig({ base: './', plugins: [loading], build: { target: 'esnext', chunkSizeWarningLimit: 900, rollupOptions: { input: pages.map(p => `${p}.html`) } } });
