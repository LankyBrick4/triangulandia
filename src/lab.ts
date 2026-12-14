// Laboratorio: arrastra los vértices y cumple los retos
import { Point, Triangle, angles, area, classifyByAngles, classifyBySides, perimeter, sides } from './geometry';
import { triangleInner } from './draw';
import { store } from './storage';
import { sfx } from './sound';
import { celebrate } from './effects';

const W = 480;
const H = 340;
const U = 40; // píxeles por unidad
const r1 = (n: number) => (Math.round(n * 10) / 10).toString();

interface Challenge {
  id: string;
  text: string;
  test(s: number[], a: number[], ar: number): boolean;
}

const near = (x: number, y: number, tol: number) => Math.abs(x - y) <= tol;

const CHALLENGES: Challenge[] = [
  { id: 'rect', text: 'Construye un triángulo <b>rectángulo</b>', test: (_s, a) => classifyByAngles(a) === 'Rectángulo' },
  { id: 'obtu', text: 'Construye un triángulo <b>obtusángulo</b>', test: (_s, a) => classifyByAngles(a) === 'Obtusángulo' },
  { id: 'isos', text: 'Construye un triángulo <b>isósceles</b>', test: (s) => classifyBySides(s) === 'Isósceles' },
  {
    id: 'isorect',
    text: 'Construye un <b>isósceles rectángulo</b>',
    test: (s, a) => classifyBySides(s) === 'Isósceles' && classifyByAngles(a) === 'Rectángulo',
  },
  { id: 'equi', text: 'Construye un triángulo <b>equilátero</b> (desactiva la cuadrícula 😉)', test: (s) => classifyBySides(s) === 'Equilátero' },
  { id: 'area6', text: 'Construye un triángulo de <b>área 6 u²</b>', test: (_s, _a, ar) => near(ar, 6, 0.01) },
  {
    id: 'pita',
    text: 'Construye el triángulo de Pitágoras <b>3 – 4 – 5</b>',
    test: (s) => {
      const t = [...s].sort((x, y) => x - y);
      return near(t[0], 3, 0.02) && near(t[1], 4, 0.02) && near(t[2], 5, 0.02);
    },
  },
  { id: 'big', text: 'Construye un triángulo de <b>área mayor que 30 u²</b>', test: (_s, _a, ar) => ar > 30 },
];

export class Lab {
  private pts: Triangle = [
    { x: 120, y: 260 },
    { x: 360, y: 260 },
    { x: 200, y: 100 },
  ];
  private snap = true;
  private dragging = -1;
  private svg!: SVGSVGElement;
  private shape!: SVGGElement;

  constructor(
    private root: HTMLElement,
    private onBack: () => void,
  ) {}

  render(): void {
    let grid = '';
    for (let x = 0; x <= W; x += U) grid += `<line x1="${x}" y1="0" x2="${x}" y2="${H}" class="grid"/>`;
    for (let y = 0; y <= H; y += U) grid += `<line x1="0" y1="${y}" x2="${W}" y2="${y}" class="grid"/>`;

    this.root.innerHTML = `
      <div class="screen lab">
        <header class="topbar">
          <button class="btn ghost" id="back">← Menú</button>
          <h2>🧪 Laboratorio de triángulos</h2>
          <label class="switch"><input type="checkbox" id="snap" checked> Cuadrícula</label>
        </header>
        <p class="hint">Arrastra los puntos <b>A</b>, <b>B</b> y <b>C</b>. Cada cuadradito mide <b>1 unidad (u)</b>.</p>
        <div class="lab-grid">
          <div class="card board">
            <svg id="board" viewBox="0 0 ${W} ${H}">
              <g>${grid}</g>
              <g id="shape"></g>
              ${[0, 1, 2].map((i) => `<circle class="handle" data-i="${i}" r="13"/>`).join('')}
            </svg>
          </div>
          <div class="side">
            <div class="card" id="data"></div>
            <div class="card">
              <h3>🎯 Retos</h3>
              <ul class="challenges" id="challenges"></ul>
            </div>
          </div>
        </div>
      </div>`;

    this.svg = this.root.querySelector('#board')!;
    this.shape = this.root.querySelector('#shape')!;
    this.root.querySelector('#back')!.addEventListener('click', () => this.onBack());
    this.root.querySelector<HTMLInputElement>('#snap')!.addEventListener('change', (e) => {
      this.snap = (e.target as HTMLInputElement).checked;
    });

    this.svg.querySelectorAll<SVGCircleElement>('.handle').forEach((h) => {
      h.addEventListener('pointerdown', (e) => {
        this.dragging = Number(h.dataset.i);
        h.setPointerCapture(e.pointerId);
        h.classList.add('active');
      });
      h.addEventListener('pointermove', (e) => this.onMove(e));
      const end = () => {
        this.dragging = -1;
        h.classList.remove('active');
        this.checkChallenges();
      };
      h.addEventListener('pointerup', end);
      h.addEventListener('pointercancel', end);
    });

    this.update();
    this.renderChallenges();
  }

  private toSvg(e: PointerEvent): Point {
    const pt = this.svg.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    const p = pt.matrixTransform(this.svg.getScreenCTM()!.inverse());
    return { x: Math.min(W - 10, Math.max(10, p.x)), y: Math.min(H - 10, Math.max(10, p.y)) };
  }

  private onMove(e: PointerEvent): void {
    if (this.dragging < 0) return;
    let p = this.toSvg(e);
    if (this.snap) p = { x: Math.round(p.x / (U / 2)) * (U / 2), y: Math.round(p.y / (U / 2)) * (U / 2) };
    const next = [...this.pts] as Triangle;
    next[this.dragging] = p;
    if (area(next) < 1) return; // evita triángulos degenerados
    this.pts = next;
    this.update();
  }

  private update(): void {
    const s = sides(this.pts).map((x) => x / U);
    const a = angles(this.pts);
    const ar = area(this.pts) / (U * U);
    const p = perimeter(this.pts) / U;
    const rightIdx = a.map((x) => Math.abs(x - 90) <= 0.5);

    this.shape.innerHTML = triangleInner(this.pts, {
      vertexLabels: ['A', 'B', 'C'],
      sideLabels: s.map((x) => `${r1(x)} u`),
      angleLabels: a.map((x) => `${Math.round(x)}°`),
      rightAngles: rightIdx,
    });
    this.svg.querySelectorAll<SVGCircleElement>('.handle').forEach((h, i) => {
      h.setAttribute('cx', String(this.pts[i].x));
      h.setAttribute('cy', String(this.pts[i].y));
    });

    const angSum = a.map((x) => Math.round(x));
    this.root.querySelector('#data')!.innerHTML = `
      <h3>📊 Datos en vivo</h3>
      <table class="data">
        <tr><td>Lados</td><td>a = ${r1(s[0])} u · b = ${r1(s[1])} u · c = ${r1(s[2])} u</td></tr>
        <tr><td>Ángulos</td><td>∠A = ${angSum[0]}° · ∠B = ${angSum[1]}° · ∠C = ${angSum[2]}°</td></tr>
        <tr><td>Suma</td><td>${angSum[0]}° + ${angSum[1]}° + ${angSum[2]}° = <b>${Math.round(a[0] + a[1] + a[2])}°</b></td></tr>
        <tr><td>Perímetro</td><td>${r1(p)} u</td></tr>
        <tr><td>Área</td><td>${r1(ar)} u²</td></tr>
      </table>
      <div class="tags">
        <span class="tag blue">${classifyBySides(s)}</span>
        <span class="tag purple">${classifyByAngles(a)}</span>
      </div>`;
  }

  private checkChallenges(): void {
    const s = sides(this.pts).map((x) => x / U);
    const a = angles(this.pts);
    const ar = area(this.pts) / (U * U);
    const done = store.get().lab;
    for (const c of CHALLENGES) {
      if (!done.includes(c.id) && c.test(s, a, ar)) {
        store.completeLab(c.id);
        sfx.win();
        celebrate();
      }
    }
    this.renderChallenges();
  }

  private renderChallenges(): void {
    const done = store.get().lab;
    this.root.querySelector('#challenges')!.innerHTML = CHALLENGES.map(
      (c) => `<li class="${done.includes(c.id) ? 'done' : ''}"><span>${done.includes(c.id) ? '✅' : '⬜'}</span> ${c.text}</li>`,
    ).join('');
  }
}

export const LAB_TOTAL = CHALLENGES.length;
