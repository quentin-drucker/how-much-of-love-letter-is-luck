// ?look=paper|print|glass|stitch   &flat shows the card face and back only   &bare hides the menu
import '@fontsource/grenze-gotisch/700.css'; import '@fontsource/im-fell-double-pica/400.css'; import '@fontsource/im-fell-double-pica-sc/400.css'; import '@fontsource/metamorphous/400.css'; import '@fontsource/jacquard-24/400.css'; import '@fontsource/alegreya/500.css'; import '@fontsource/alegreya/600.css';
import { LOOKS } from './looks.js'; import { stage } from './stage.js';
const q = new URLSearchParams(location.search), id = LOOKS[q.get('look')] ? q.get('look') : 'paper', L = LOOKS[id];
document.querySelector('nav').innerHTML = Object.entries(LOOKS).map(([k, l]) => `<a href="?look=${k}" ${k === id ? 'aria-current="page"' : ''} title="${l.line}">${l.name}</a>`).join(''); if (q.has('bare')) document.body.className = 'bare';
await Promise.all(['700 90px "Grenze Gotisch"', '90px "IM Fell Double Pica"', '90px "IM Fell Double Pica SC"', '90px Metamorphous', '90px "Jacquard 24"', '500 50px Alegreya', '600 50px Alegreya'].map(f => document.fonts.load(f)));
const face = L.face(), back = L.back();
if (q.has('flat')) { const d = document.createElement('div'); d.id = 'flat'; d.append(face, back); document.body.append(d); } else await stage(document.querySelector('#s'), id, face, back);
document.title = 'ready';
