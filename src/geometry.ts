// Funciones de geometría para triángulos

export interface Point {
  x: number;
  y: number;
}

/** Triángulo con vértices A, B, C (en ese orden). */
export type Triangle = [Point, Point, Point];

export type BySides = 'Equilátero' | 'Isósceles' | 'Escaleno';
export type ByAngles = 'Acutángulo' | 'Rectángulo' | 'Obtusángulo';

const RAD = Math.PI / 180;

export const dist = (p: Point, q: Point): number => Math.hypot(p.x - q.x, p.y - q.y);

/** Lados a, b, c (a es opuesto a A, b opuesto a B, c opuesto a C). */
export function sides([A, B, C]: Triangle): [number, number, number] {
  return [dist(B, C), dist(A, C), dist(A, B)];
}

/** Ángulos interiores en grados, calculados con la ley de cosenos. */
export function angles(t: Triangle): [number, number, number] {
  const [a, b, c] = sides(t);
  const clamp = (v: number) => Math.min(1, Math.max(-1, v));
  const A = Math.acos(clamp((b * b + c * c - a * a) / (2 * b * c))) / RAD;
  const B = Math.acos(clamp((a * a + c * c - b * b) / (2 * a * c))) / RAD;
  return [A, B, 180 - A - B];
}

/** Área con la fórmula del determinante (fórmula de la "lazada"). */
export function area([A, B, C]: Triangle): number {
  return Math.abs((B.x - A.x) * (C.y - A.y) - (C.x - A.x) * (B.y - A.y)) / 2;
}

export function perimeter(t: Triangle): number {
  return sides(t).reduce((s, x) => s + x, 0);
}

export function classifyBySides(s: number[], relTol = 0.02): BySides {
  const eq = (x: number, y: number) => Math.abs(x - y) <= relTol * Math.max(x, y);
  const [a, b, c] = s;
  if (eq(a, b) && eq(b, c) && eq(a, c)) return 'Equilátero';
  if (eq(a, b) || eq(b, c) || eq(a, c)) return 'Isósceles';
  return 'Escaleno';
}

export function classifyByAngles(ang: number[], tol = 0.5): ByAngles {
  const max = Math.max(...ang);
  if (Math.abs(max - 90) <= tol) return 'Rectángulo';
  return max > 90 ? 'Obtusángulo' : 'Acutángulo';
}

/** Construye un triángulo a partir de los ángulos A y B (en grados) y la base AB. */
export function fromAngles(A: number, B: number, base = 1): Triangle {
  const C = 180 - A - B;
  const b = (base * Math.sin(B * RAD)) / Math.sin(C * RAD);
  return [
    { x: 0, y: 0 },
    { x: base, y: 0 },
    { x: b * Math.cos(A * RAD), y: b * Math.sin(A * RAD) },
  ];
}

/** Gira el triángulo alrededor de su baricentro. */
export function rotate(t: Triangle, deg: number): Triangle {
  const g = centroid(t);
  const c = Math.cos(deg * RAD);
  const s = Math.sin(deg * RAD);
  return t.map((p) => ({
    x: g.x + (p.x - g.x) * c - (p.y - g.y) * s,
    y: g.y + (p.x - g.x) * s + (p.y - g.y) * c,
  })) as Triangle;
}

export function centroid(t: Triangle): Point {
  return { x: (t[0].x + t[1].x + t[2].x) / 3, y: (t[0].y + t[1].y + t[2].y) / 3 };
}

/** Escala el triángulo para que su lado mayor mida `longest`. */
export function scaleToLongest(t: Triangle, longest: number): Triangle {
  const k = longest / Math.max(...sides(t));
  return t.map((p) => ({ x: p.x * k, y: p.y * k })) as Triangle;
}
