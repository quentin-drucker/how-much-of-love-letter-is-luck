// The favor token: a glossy domed puck of red wax, about 19 mm wide and 1 cm tall, with a gold design printed on top.
// Units: 1 = 1 cm. The design is public/art/token-gold.svg.
import * as THREE from 'three';
import { loadArt } from './cards.js';

export const TOKEN = { radius: .95, height: 1 };
const FLAT = .8;                               // radius of the flat top; the shoulder rolls off outside it
const RING = 1200 / 3360;                      // the printed ring's radius inside the drawing

// A design is { body, draw(g, size, relief) }; without one, the token copies the real one
export async function makeToken(design) {
  const { radius: R, height: H } = TOKEN, pts = [new THREE.Vector2(0, 0), new THREE.Vector2(R * .8, 0)];
  for (let i = 0; i <= 8; i++) { const a = -Math.PI / 2 + i / 8 * Math.PI / 2; pts.push(new THREE.Vector2(R - .14 + .14 * Math.cos(a), .14 + .14 * Math.sin(a))); }
  for (let i = 1; i <= 16; i++) { const a = i / 16 * Math.PI / 2; pts.push(new THREE.Vector2(FLAT + (R - FLAT) * Math.cos(a) ** .9, H - .42 + .40 * Math.sin(a) ** .9)); }
  for (let i = 1; i <= 8; i++) { const t = i / 8; pts.push(new THREE.Vector2(FLAT * (1 - t), H - .02 + .02 * Math.sin(t * Math.PI / 2))); }  // barely domed
  const body = new THREE.Mesh(new THREE.LatheGeometry(pts, 96), new THREE.MeshPhysicalMaterial({ color: design?.body ?? '#6e0719', roughness: .5, clearcoat: .35, clearcoatRoughness: .25 }));

  const size = 1024, art = design ? null : await loadArt('token-gold.svg'), layer = () => { const c = document.createElement('canvas'); c.width = c.height = size; return [c, c.getContext('2d')]; };
  const [c, g] = layer(), scale = size * .48 / RING, at = (size - scale) / 2;
  g.fillStyle = '#300015'; g.beginPath(); g.arc(size / 2, size / 2, size * .48, 0, 7); g.fill();       // the darker field behind the scales
  if (art) g.drawImage(art, at, at, scale, scale); design?.draw(g, size, false);
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const [m, mg] = layer(); mg.fillStyle = '#000'; mg.fillRect(0, 0, size, size); if (art) mg.drawImage(art, at, at, scale, scale); design?.draw(mg, size, true);
  const relief = new THREE.CanvasTexture(m);
  const disc = new THREE.CircleGeometry(1, 96); disc.rotateX(-Math.PI / 2);
  const print = new THREE.Mesh(disc, new THREE.MeshPhysicalMaterial({ map, transparent: true, roughness: .6, bumpMap: relief, bumpScale: 1.2, envMapIntensity: .5, polygonOffset: true, polygonOffsetFactor: -2 }));
  const r = FLAT * .92 / .96; print.scale.set(r, 1, r); print.position.y = H + .003;
  const token = new THREE.Group(); token.add(body, print); token.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); print.castShadow = false;
  return token;
}
