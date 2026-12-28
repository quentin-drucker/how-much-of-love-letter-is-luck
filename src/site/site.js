// Shared by every page around the game: header, footer, paper clouds, and the drawn cards.
import '@fontsource/grenze-gotisch/700.css';
import '@fontsource/alegreya/500.css';
import '@fontsource/alegreya/600.css';
import './site.css';
import { setCursor, burst } from '../art/cursor.js';

setCursor('paper'); addEventListener('click', e => { if (e.detail) burst('paper', e.clientX, e.clientY); }, true);   // not for keyboard clicks

const PAGES = [['./', 'Introduction'], ['play.html', 'Play or watch'], ['assess.html', 'Assess a game'], ['results.html', 'Results'], ['credits.html', 'Credits']], REPO = 'https://github.com/quentin-drucker/how-much-of-love-letter-is-luck';
const here = document.body.dataset.page;
document.body.insertAdjacentHTML('afterbegin', `<a class="skip" href="#main">Skip to content</a><header id="top" class="wrap">${here === './' ? '<span></span>' : '<a href="./">How Much of Love Letter Is Luck?</a>'}<nav aria-label="Pages">${PAGES.map(([u, t]) => `<a href="${u}" ${u === here ? 'aria-current="page"' : ''}>${t}</a>`).join('')}<a href="${REPO}">Source code</a></nav></header>`);
document.body.insertAdjacentHTML('beforeend', `<footer><div class="clouds" data-to="gold"></div><div><div class="wrap"><p>A fan-made study by Quentin Drucker. Love Letter is a game by Seiji Kanai, published by Z-Man Games, who are not involved. <a href="credits.html">Credits</a></p></div></div></footer>`);

// Rows of paper clouds, back to front
const scallops = (seed, top, r, w = 1600, h = 150) => { let d = `M0 ${h} V${top}`, x = 0, k = seed; while (x < w) { k = (k * 16807) % 2147483647; const s = r * (.75 + k / 2147483647 * .7); d += `a${s / 2} ${s / 2.3} 0 0 1 ${s} 0`; x += s; } return `${d} V${h} Z`; };
document.querySelectorAll('.clouds').forEach((el, i) => { el.innerHTML = `<svg viewBox="0 0 1600 150" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${[['#33479a', 66, 190], ['#cf3a3c', 88, 150], ['#f0673f', 108, 210], ['#ff9160', 124, 130], ['#f3b64a', 141, 240]].map(([c, y, r], j) => `<path d="${scallops(11 + i * 5 + j, y, r)}" fill="${c}"/>`).join('')}</svg>`; });

// The paper cards, drawn once per page and only where asked for
let looks; const faces = new Map();
export async function paper() { if (!looks) { looks = await import('../art/looks.js'); await looks.fonts(); } return looks.DRAWN.paper; }
export async function face(v) { const L = await paper(); if (!faces.has(v)) { faces.set(v, L.face(v)); await new Promise(r => setTimeout(r)); } return faces.get(v); }
export async function put(canvas, v, width) { const f = await face(v); canvas.width = width; canvas.height = Math.round(width * 1.397); const g = canvas.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(f, 0, 0, canvas.width, canvas.height); return canvas; }

export const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
export const pct = (x, d = 0) => `${(x * 100).toFixed(d)}%`;
