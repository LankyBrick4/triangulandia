// Dibujo de triángulos en SVG
import { Point, Triangle, centroid } from './geometry';

export interface DrawOptions {
  /** Etiquetas de los vértices, ej. ['A','B','C'] */
  vertexLabels?: (string | undefined)[];
  /** Etiquetas de los lados [a = BC, b = CA, c = AB] */
  sideLabels?: (string | undefined)[];
  /** Etiquetas de los ángulos en cada vértice */
  angleLabels?: (string | undefined)[];
  /** Marca de ángulo recto (cuadradito) en cada vértice */
  rightAngles?: boolean[];
  /** Cantidad de rayitas (marcas de igualdad) en cada lado */
  ticks?: number[];
  /** Dibuja la altura desde este vértice */
  heightFrom?: number;
  heightLabel?: string;
  /** Dibuja el ángulo exterior en este vértice */
  exteriorAt?: number;
  exteriorLabel?: string;
  /** Resalta un lado desconocido */
  unknownSide?: number;
  width?: number;
  height?: number;
}

const add = (p: Point, q: Point): Point => ({ x: p.x + q.x, y: p.y + q.y });
const sub = (p: Point, q: Point): Point => ({ x: p.x - q.x, y: p.y - q.y });
const mul = (p: Point, k: number): Point => ({ x: p.x * k, y: p.y * k });
const dot = (p: Point, q: Point) => p.x * q.x + p.y * q.y;
const len = (p: Point) => Math.hypot(p.x, p.y);
const unit = (p: Point): Point => {
  const l = len(p) || 1;
  return { x: p.x / l, y: p.y / l };
};
const f = (n: number) => n.toFixed(1);

const text = (p: Point, s: string, cls: string) =>
  `<text x="${f(p.x)}" y="${f(p.y)}" class="${cls}" text-anchor="middle" dominant-baseline="central">${s}</text>`;
const line = (p: Point, q: Point, cls: string) =>
  `<line x1="${f(p.x)}" y1="${f(p.y)}" x2="${f(q.x)}" y2="${f(q.y)}" class="${cls}"/>`;

function arc(P: Point, u: Point, v: Point, r: number, cls = 'arc'): string {
  const a = add(P, mul(u, r));
  const b = add(P, mul(v, r));
  const cross = u.x * v.y - u.y * v.x;
  return `<path class="${cls}" d="M${f(a.x)} ${f(a.y)} A${r} ${r} 0 0 ${cross > 0 ? 1 : 0} ${f(b.x)} ${f(b.y)}"/>`;
}

function square(P: Point, u: Point, v: Point, s: number): string {
  const a = add(P, mul(u, s));
  const b = add(a, mul(v, s));
  const c = add(P, mul(v, s));
  return `<polyline class="right-mark" points="${f(a.x)},${f(a.y)} ${f(b.x)},${f(b.y)} ${f(c.x)},${f(c.y)}"/>`;
}

/** Ajusta el triángulo (coordenadas matemáticas) a la caja w×h de la pantalla (eje y invertido). */
export function fit(t: Triangle, w: number, h: number, pad: number): Triangle {
  const xs = t.map((p) => p.x);
  const ys = t.map((p) => p.y);
  const minX = Math.min(...xs);
  const minY = Math.min(...ys);
  const dx = Math.max(...xs) - minX || 1;
  const dy = Math.max(...ys) - minY || 1;
  const s = Math.min((w - 2 * pad) / dx, (h - 2 * pad) / dy);
  const ox = (w - dx * s) / 2;
  const oy = (h - dy * s) / 2;
  return t.map((p) => ({ x: ox + (p.x - minX) * s, y: h - oy - (p.y - minY) * s })) as Triangle;
}

/** Elementos SVG de un triángulo que ya está en coordenadas de pantalla. */
export function triangleInner(t: Triangle, o: DrawOptions = {}): string {
  const out: string[] = [];
  const G = centroid(t);

  out.push(`<polygon class="tri" points="${t.map((p) => `${f(p.x)},${f(p.y)}`).join(' ')}"/>`);

  // Lado desconocido resaltado
  if (o.unknownSide !== undefined) {
    const k = o.unknownSide;
    out.push(line(t[(k + 1) % 3], t[(k + 2) % 3], 'side-unknown'));
  }

  // Altura
  if (o.heightFrom !== undefined) {
    const i = o.heightFrom;
    const P = t[i];
    const Q = t[(i + 1) % 3];
    const R = t[(i + 2) % 3];
    const d = unit(sub(R, Q));
    const L = len(sub(R, Q));
    const tp = dot(sub(P, Q), d);
    const F = add(Q, mul(d, tp));
    if (tp < 0) out.push(line(Q, F, 'ext'));
    if (tp > L) out.push(line(R, F, 'ext'));
    out.push(line(P, F, 'height'));
    const up = unit(sub(P, F));
    const along = tp > L / 2 ? mul(d, -1) : d;
    out.push(square(F, along, up, 9));
    if (o.heightLabel) {
      const M = mul(add(P, F), 0.5);
      const pos = add(M, mul(along, -24));
      out.push(text(pos, o.heightLabel, 'h-label'));
    }
  }

  // Lados: rayitas y etiquetas
  for (let k = 0; k < 3; k++) {
    const Q = t[(k + 1) % 3];
    const R = t[(k + 2) % 3];
    const M = mul(add(Q, R), 0.5);
    const d = unit(sub(R, Q));
    const n = { x: -d.y, y: d.x };
    const count = o.ticks?.[k] ?? 0;
    for (let j = 0; j < count; j++) {
      const c = add(M, mul(d, (j - (count - 1) / 2) * 6));
      out.push(line(add(c, mul(n, -7)), add(c, mul(n, 7)), 'tick'));
    }
    const lbl = o.sideLabels?.[k];
    if (lbl) {
      const outward = unit(sub(M, G));
      out.push(text(add(M, mul(outward, 22)), lbl, o.unknownSide === k ? 's-label unknown' : 's-label'));
    }
  }

  // Ángulos
  for (let i = 0; i < 3; i++) {
    const P = t[i];
    const u = unit(sub(t[(i + 1) % 3], P));
    const v = unit(sub(t[(i + 2) % 3], P));
    const lbl = o.angleLabels?.[i];
    if (o.rightAngles?.[i]) out.push(square(P, u, v, 14));
    else if (lbl) out.push(arc(P, u, v, 22));
    if (lbl) {
      const half = Math.acos(Math.max(-1, Math.min(1, dot(u, v)))) / 2;
      const r = Math.min(70, Math.max(40, 16 / Math.sin(half || 0.01)));
      out.push(text(add(P, mul(unit(add(u, v)), r)), lbl, lbl.includes('?') ? 'a-label unknown' : 'a-label'));
    }
  }

  // Ángulo exterior
  if (o.exteriorAt !== undefined) {
    const i = o.exteriorAt;
    const P = t[i];
    const u = unit(sub(P, t[(i + 1) % 3]));
    const v = unit(sub(t[(i + 2) % 3], P));
    out.push(line(P, add(P, mul(u, 48)), 'ext'));
    out.push(arc(P, u, v, 20, 'arc ext-arc'));
    if (o.exteriorLabel) out.push(text(add(P, mul(unit(add(u, v)), 38)), o.exteriorLabel, 'a-label unknown'));
  }

  // Vértices
  for (let i = 0; i < 3; i++) {
    out.push(`<circle cx="${f(t[i].x)}" cy="${f(t[i].y)}" r="3.5" class="vertex"/>`);
    const lbl = o.vertexLabels?.[i];
    if (lbl) out.push(text(add(t[i], mul(unit(sub(t[i], G)), 16)), lbl, 'v-label'));
  }
  return out.join('');
}

/** SVG completo: ajusta el triángulo a la caja y lo dibuja. */
export function triangleSVG(t: Triangle, o: DrawOptions = {}): string {
  const w = o.width ?? 360;
  const h = o.height ?? 250;
  return `<svg class="figure" viewBox="0 0 ${w} ${h}" role="img">${triangleInner(fit(t, w, h, 50), o)}</svg>`;
}

/** Tres "palitos" para el juego de la desigualdad triangular. */
export function sticksSVG(lengths: number[]): string {
  const max = Math.max(...lengths);
  const colors = ['#ff7a45', '#3b82f6', '#22c55e'];
  const rows = lengths
    .map((l, i) => {
      const w = (l / max) * 260;
      const y = 30 + i * 50;
      return `<rect x="20" y="${y}" width="${f(w)}" height="16" rx="8" fill="${colors[i]}"/>
        <text x="${f(w + 32)}" y="${y + 8}" class="stick-label" dominant-baseline="central">${l} cm</text>`;
    })
    .join('');
  return `<svg class="figure" viewBox="0 0 360 170" role="img">${rows}</svg>`;
}
