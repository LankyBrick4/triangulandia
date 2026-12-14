// Generadores de preguntas para cada modo de juego
import {
  ByAngles,
  BySides,
  Triangle,
  fromAngles,
  rotate,
  scaleToLongest,
  sides,
} from './geometry';
import { sticksSVG, triangleSVG } from './draw';

export interface Question {
  prompt: string;
  figure?: string;
  kind: 'options' | 'number';
  options?: string[];
  answer: string | number;
  /** Tolerancia para respuestas numéricas */
  tolerance?: number;
  unit?: string;
  explanation: string;
}

export interface Mode {
  id: string;
  title: string;
  emoji: string;
  color: string;
  description: string;
  theory: string;
  /** level = número de pregunta (0..9): la dificultad sube con él */
  generate(level: number): Question;
}

// ---------- utilidades ----------
export const randInt = (a: number, b: number) => a + Math.floor(Math.random() * (b - a + 1));
export const pick = <T>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
const fmt = (n: number, d = 1) => (Math.round(n * 10 ** d) / 10 ** d).toString();
const LETTERS: [string, string, string] = ['A', 'B', 'C'];

/** Crea 4 opciones numéricas: la correcta + 3 distractores plausibles. */
function numericOptions(correct: number, candidates: number[], unit = '°'): string[] {
  const set = new Set<number>();
  for (const c of shuffle(candidates)) {
    if (c > 0 && c < 360 && c !== correct) set.add(c);
    if (set.size === 3) break;
  }
  let k = 1;
  while (set.size < 3) {
    const c = correct + (k % 2 ? 1 : -1) * 10 * Math.ceil(k / 2);
    if (c > 0 && c !== correct) set.add(c);
    k++;
  }
  return shuffle([correct, ...set]).map((n) => `${n}${unit}`);
}

function distinct(vals: number[], gap: number): boolean {
  for (let i = 0; i < vals.length; i++)
    for (let j = i + 1; j < vals.length; j++) if (Math.abs(vals[i] - vals[j]) < gap) return false;
  return true;
}

// ============ 1. CLASIFICA ============
type Combo = [BySides, ByAngles];
const COMBOS: Combo[] = [
  ['Equilátero', 'Acutángulo'],
  ['Isósceles', 'Acutángulo'],
  ['Isósceles', 'Rectángulo'],
  ['Isósceles', 'Obtusángulo'],
  ['Escaleno', 'Acutángulo'],
  ['Escaleno', 'Rectángulo'],
  ['Escaleno', 'Obtusángulo'],
];
const comboName = ([s, a]: Combo) => `${s} ${a.toLowerCase()}`;

function anglesFor([s, a]: Combo): number[] {
  if (s === 'Equilátero') return [60, 60, 60];
  if (s === 'Isósceles') {
    let base: number;
    if (a === 'Rectángulo') base = 45;
    else if (a === 'Acutángulo') {
      do base = randInt(50, 80);
      while (base === 60);
    } else base = randInt(20, 40);
    return [base, base, 180 - 2 * base];
  }
  for (;;) {
    let t: number[];
    if (a === 'Rectángulo') {
      const x = randInt(22, 68);
      t = [90, x, 90 - x];
    } else if (a === 'Obtusángulo') {
      const o = randInt(100, 140);
      const x = randInt(15, 165 - o);
      t = [o, x, 180 - o - x];
    } else {
      const x = randInt(35, 85);
      const y = randInt(35, 85);
      t = [x, y, 180 - x - y];
      if (t[2] >= 90 || t[2] < 25) continue;
    }
    if (distinct(t, 8)) return t;
  }
}

const sideExplain: Record<BySides, string> = {
  Equilátero: 'Sus <b>tres lados son iguales</b> → es <b>equilátero</b>.',
  Isósceles: 'Tiene <b>exactamente dos lados iguales</b> → es <b>isósceles</b>.',
  Escaleno: 'Sus <b>tres lados son diferentes</b> → es <b>escaleno</b>.',
};

function angleExplain(a: ByAngles, ang: number[]): string {
  const max = Math.max(...ang);
  if (a === 'Rectángulo') return 'Tiene un <b>ángulo recto (90°)</b> → es <b>rectángulo</b>.';
  if (a === 'Obtusángulo') return `Tiene un ángulo de <b>${max}°</b>, mayor que 90° (obtuso) → es <b>obtusángulo</b>.`;
  return `Sus tres ángulos son <b>menores que 90°</b> (el mayor mide ${max}°) → es <b>acutángulo</b>.`;
}

const classify: Mode = {
  id: 'clasifica',
  title: 'Clasifica',
  emoji: '🔍',
  color: '#3b82f6',
  description: '¿Equilátero, isósceles o escaleno? ¿Acutángulo, rectángulo u obtusángulo?',
  theory: `
    <h3>Según sus lados</h3>
    <ul>
      <li><b>Equilátero:</b> 3 lados iguales.</li>
      <li><b>Isósceles:</b> 2 lados iguales.</li>
      <li><b>Escaleno:</b> 3 lados diferentes.</li>
    </ul>
    <h3>Según sus ángulos</h3>
    <ul>
      <li><b>Acutángulo:</b> 3 ángulos agudos (menores que 90°).</li>
      <li><b>Rectángulo:</b> 1 ángulo recto (90°).</li>
      <li><b>Obtusángulo:</b> 1 ángulo obtuso (mayor que 90°).</li>
    </ul>
    <p class="tip">💡 Las rayitas sobre los lados indican que esos lados miden lo mismo.</p>`,
  generate(level) {
    const combo = pick(COMBOS);
    const ang = shuffle(anglesFor(combo));
    let t: Triangle = fromAngles(ang[0], ang[1]);
    t = rotate(t, level < 3 ? randInt(-15, 15) : randInt(0, 359));
    t = scaleToLongest(t, randInt(6, 12));
    const s = sides(t);

    // Rayitas en lados iguales
    const ticks = [0, 0, 0];
    const eq = (x: number, y: number) => Math.abs(x - y) < 1e-6;
    if (combo[0] === 'Equilátero') ticks.fill(1);
    else if (combo[0] === 'Isósceles')
      for (let i = 0; i < 3; i++)
        for (let j = 0; j < 3; j++) if (i !== j && eq(s[i], s[j])) ticks[i] = 1;

    const ask: 'lados' | 'angulos' | 'ambos' =
      level < 3 ? pick(['lados', 'angulos'] as const) : pick(['lados', 'angulos', 'ambos'] as const);
    // Ángulo i está en el vértice i; el lado i es el opuesto al vértice i
    // fromAngles(A,B) ubica A en el vértice 0, B en el 1, C en el 2.
    const showSides = ask !== 'angulos';
    const showAngles = ask !== 'lados';
    const figure = triangleSVG(t, {
      sideLabels: showSides ? s.map((x) => `${fmt(x)} cm`) : undefined,
      ticks: showSides ? ticks : undefined,
      angleLabels: showAngles ? ang.map((a) => `${a}°`) : undefined,
      rightAngles: showAngles ? ang.map((a) => a === 90) : undefined,
    });

    if (ask === 'lados')
      return {
        prompt: 'Clasifica este triángulo según sus <b>lados</b>:',
        figure,
        kind: 'options',
        options: ['Equilátero', 'Isósceles', 'Escaleno'],
        answer: combo[0],
        explanation: sideExplain[combo[0]],
      };
    if (ask === 'angulos')
      return {
        prompt: 'Clasifica este triángulo según sus <b>ángulos</b>:',
        figure,
        kind: 'options',
        options: ['Acutángulo', 'Rectángulo', 'Obtusángulo'],
        answer: combo[1],
        explanation: angleExplain(combo[1], ang),
      };
    const wrong = shuffle(COMBOS.filter((c) => c !== combo)).slice(0, 3);
    return {
      prompt: 'Clasifícalo según sus <b>lados y sus ángulos</b> a la vez:',
      figure,
      kind: 'options',
      options: shuffle([combo, ...wrong]).map(comboName),
      answer: comboName(combo),
      explanation: `${sideExplain[combo[0]]}<br>${angleExplain(combo[1], ang)}`,
    };
  },
};

// ============ 2. ÁNGULO PERDIDO ============
const missingAngle: Mode = {
  id: 'angulos',
  title: 'Ángulo perdido',
  emoji: '📐',
  color: '#a855f7',
  description: 'Usa la suma de ángulos interiores (180°) para encontrar el ángulo que falta.',
  theory: `
    <h3>La regla de oro</h3>
    <p>En todo triángulo, los tres ángulos interiores suman <b>180°</b>:</p>
    <p class="formula">∠A + ∠B + ∠C = 180°</p>
    <h3>Triángulo isósceles</h3>
    <p>Los dos ángulos de la base son <b>iguales</b>.</p>
    <h3>Ángulo exterior</h3>
    <p>Un ángulo exterior es igual a la <b>suma de los dos ángulos interiores no adyacentes</b>.</p>
    <p class="tip">💡 Truco: el ángulo exterior y su interior vecino suman 180°.</p>`,
  generate(level) {
    const r = Math.random();

    // Ángulo exterior
    if (level >= 5 && r < 0.35) {
      const A = randInt(30, 80);
      const B = randInt(30, 150 - A);
      const t = rotate(fromAngles(A, B), randInt(-10, 10));
      const ext = A + B;
      return {
        prompt: '¿Cuánto mide el <b>ángulo exterior</b> marcado con <b>?</b>',
        figure: triangleSVG(t, {
          vertexLabels: LETTERS,
          angleLabels: [`${A}°`, `${B}°`, undefined],
          exteriorAt: 2,
          exteriorLabel: '?',
        }),
        kind: 'options',
        options: numericOptions(ext, [180 - ext, 180 - A, 180 - B, ext + 10, ext - 10]),
        answer: `${ext}°`,
        explanation: `El ángulo exterior es igual a la suma de los dos interiores no adyacentes:<br><span class="formula">${A}° + ${B}° = ${ext}°</span>`,
      };
    }

    // Isósceles
    if (level >= 2 && r < 0.65) {
      const apex = randInt(10, 70) * 2;
      const base = (180 - apex) / 2;
      const askBase = Math.random() < 0.5;
      // Vértice 2 = ápice, vértices 0 y 1 = base
      const t = rotate(fromAngles(base, base), randInt(-10, 10));
      const correct = askBase ? base : apex;
      return {
        prompt: `Este triángulo es <b>isósceles</b>. ¿Cuánto mide el ángulo marcado con <b>?</b>`,
        figure: triangleSVG(t, {
          ticks: [1, 1, 0],
          angleLabels: askBase ? [undefined, '?', `${apex}°`] : [`${base}°`, undefined, '?'],
          rightAngles: [false, false, apex === 90 && askBase],
        }),
        kind: 'options',
        options: numericOptions(correct, askBase ? [180 - apex, apex, 90 - apex / 2 + 10] : [base, 180 - base, 180 - 3 * base]),
        answer: `${correct}°`,
        explanation: askBase
          ? `Los ángulos de la base son iguales: <span class="formula">(180° − ${apex}°) ÷ 2 = ${base}°</span>`
          : `Los dos ángulos de la base miden ${base}°: <span class="formula">180° − ${base}° − ${base}° = ${apex}°</span>`,
      };
    }

    // Básico
    const A = randInt(25, 100);
    const B = randInt(20, 160 - A);
    const C = 180 - A - B;
    const t = rotate(fromAngles(A, B), randInt(-15, 15));
    return {
      prompt: '¿Cuánto mide el ángulo <b>C</b>?',
      figure: triangleSVG(t, {
        vertexLabels: LETTERS,
        angleLabels: [`${A}°`, `${B}°`, '?'],
        rightAngles: [A === 90, B === 90, false],
      }),
      kind: 'options',
      options: numericOptions(C, [A + B, 180 - A, 180 - B, 90 - A, C + 10, C - 10]),
      answer: `${C}°`,
      explanation: `Los ángulos suman 180°: <span class="formula">C = 180° − ${A}° − ${B}° = ${C}°</span>`,
    };
  },
};

// ============ 3. PITÁGORAS ============
const TRIPLES = [
  [3, 4, 5],
  [6, 8, 10],
  [5, 12, 13],
  [8, 15, 17],
  [9, 12, 15],
  [7, 24, 25],
  [20, 21, 29],
  [12, 16, 20],
];

const pythagoras: Mode = {
  id: 'pitagoras',
  title: 'Pitágoras',
  emoji: '⚡',
  color: '#f59e0b',
  description: 'Encuentra el lado que falta en un triángulo rectángulo.',
  theory: `
    <h3>Teorema de Pitágoras</h3>
    <p>En un triángulo <b>rectángulo</b>, el cuadrado de la hipotenusa es igual a la suma de los cuadrados de los catetos:</p>
    <p class="formula">c² = a² + b²</p>
    <ul>
      <li>La <b>hipotenusa (c)</b> es el lado opuesto al ángulo recto. ¡Es el lado más largo!</li>
      <li>Los <b>catetos (a y b)</b> forman el ángulo recto.</li>
    </ul>
    <p>Para hallar un cateto: <span class="formula">a = √(c² − b²)</span></p>
    <p class="tip">💡 Ternas famosas: 3-4-5, 5-12-13, 8-15-17.</p>`,
  generate(level) {
    let a: number, b: number, c: number;
    let decimals = false;
    if (level >= 7 && Math.random() < 0.5) {
      a = randInt(2, 9);
      b = randInt(2, 9);
      c = Math.hypot(a, b);
      decimals = !Number.isInteger(c);
    } else {
      [a, b, c] = pick(TRIPLES).map((x) => x * (level < 4 ? 1 : pick([1, 1, 2])));
      if (Math.random() < 0.5) [a, b] = [b, a];
    }
    const hideHyp = level < 2 || decimals || Math.random() < 0.5;
    // Vértices: 0 = ángulo recto (origen), 1 = (a,0), 2 = (0,b)
    // Lado 0 (opuesto al vértice 0) = hipotenusa; lado 1 = cateto vertical b; lado 2 = cateto horizontal a
    let t: Triangle = [
      { x: 0, y: 0 },
      { x: a, y: 0 },
      { x: 0, y: b },
    ];
    if (level >= 3) t = rotate(t, randInt(-30, 30));
    const hideLeg = pick([1, 2]);
    const labels = [`${hideHyp ? '?' : fmt(c)} cm`, `${b} cm`, `${a} cm`];
    if (!hideHyp) labels[hideLeg] = '? cm';
    const unknown = hideHyp ? 0 : hideLeg;
    const answer = hideHyp ? c : hideLeg === 1 ? b : a;
    const known = hideHyp ? null : hideLeg === 1 ? a : b;

    const explanation = hideHyp
      ? `<span class="formula">c² = ${a}² + ${b}² = ${a * a} + ${b * b} = ${a * a + b * b}</span><br>
         <span class="formula">c = √${a * a + b * b} ${decimals ? '≈' : '='} ${fmt(c)} cm</span>`
      : `<span class="formula">cateto² = ${c}² − ${known}² = ${c * c} − ${known! * known!} = ${c * c - known! * known!}</span><br>
         <span class="formula">cateto = √${c * c - known! * known!} = ${answer} cm</span>`;

    return {
      prompt: hideHyp
        ? `Calcula la <b>hipotenusa</b>${decimals ? ' (redondea a 1 decimal)' : ''}:`
        : 'Calcula el <b>cateto</b> que falta:',
      figure: triangleSVG(t, {
        sideLabels: labels,
        rightAngles: [true, false, false],
        unknownSide: unknown,
      }),
      kind: 'number',
      answer: decimals ? Math.round(answer * 10) / 10 : answer,
      tolerance: decimals ? 0.051 : 0.001,
      unit: 'cm',
      explanation,
    };
  },
};

// ============ 4. ÁREA Y PERÍMETRO ============
const areaMode: Mode = {
  id: 'area',
  title: 'Área y perímetro',
  emoji: '📏',
  color: '#22c55e',
  description: 'Calcula áreas, perímetros y alturas de triángulos.',
  theory: `
    <h3>Área</h3>
    <p class="formula">Área = (base × altura) ÷ 2</p>
    <p>La <b>altura</b> es el segmento perpendicular trazado desde un vértice hasta el lado opuesto (o su prolongación).</p>
    <h3>Perímetro</h3>
    <p class="formula">Perímetro = a + b + c</p>
    <p>Es la suma de las longitudes de los tres lados.</p>
    <h3>Despejando la altura</h3>
    <p class="formula">altura = (2 × Área) ÷ base</p>
    <p class="tip">💡 En un triángulo obtusángulo, la altura puede caer fuera del triángulo.</p>`,
  generate(level) {
    const r = Math.random();

    // Perímetro
    if (level >= 2 && r < 0.3) {
      let a: number, b: number, c: number;
      do {
        a = randInt(3, 15);
        b = randInt(3, 15);
        c = randInt(3, 15);
      } while (a + b <= c + 1 || a + c <= b + 1 || b + c <= a + 1);
      // Construcción por la ley de cosenos: A=(0,0), B=(c,0)
      const x = (b * b + c * c - a * a) / (2 * c);
      const y = Math.sqrt(Math.max(0, b * b - x * x));
      const t: Triangle = [{ x: 0, y: 0 }, { x: c, y: 0 }, { x, y }];
      const p = a + b + c;
      return {
        prompt: '¿Cuál es el <b>perímetro</b> de este triángulo?',
        figure: triangleSVG(t, { sideLabels: [`${a} cm`, `${b} cm`, `${c} cm`] }),
        kind: 'number',
        answer: p,
        tolerance: 0.001,
        unit: 'cm',
        explanation: `<span class="formula">P = ${a} + ${b} + ${c} = ${p} cm</span>`,
      };
    }

    const base = randInt(3, 14);
    const h = randInt(2, 12);
    const apexX = randInt(-3, base + 3);
    const t: Triangle = [{ x: 0, y: 0 }, { x: base, y: 0 }, { x: apexX, y: h }];
    const A = (base * h) / 2;

    // Hallar la altura conociendo el área
    if (level >= 6 && r < 0.65) {
      return {
        prompt: `El área de este triángulo es <b>${fmt(A)} cm²</b>. ¿Cuánto mide su <b>altura</b>?`,
        figure: triangleSVG(t, { sideLabels: [undefined, undefined, `${base} cm`], heightFrom: 2, heightLabel: 'h = ?' }),
        kind: 'number',
        answer: h,
        tolerance: 0.001,
        unit: 'cm',
        explanation: `<span class="formula">h = (2 × ${fmt(A)}) ÷ ${base} = ${fmt(2 * A)} ÷ ${base} = ${h} cm</span>`,
      };
    }

    return {
      prompt: '¿Cuál es el <b>área</b> de este triángulo?',
      figure: triangleSVG(t, { sideLabels: [undefined, undefined, `${base} cm`], heightFrom: 2, heightLabel: `${h} cm` }),
      kind: 'number',
      answer: A,
      tolerance: 0.001,
      unit: 'cm²',
      explanation: `<span class="formula">Área = (${base} × ${h}) ÷ 2 = ${base * h} ÷ 2 = ${fmt(A)} cm²</span>`,
    };
  },
};

// ============ 5. ¿EXISTE EL TRIÁNGULO? ============
const YES = 'Sí, se puede formar';
const NO = 'No, es imposible';

const existence: Mode = {
  id: 'existe',
  title: '¿Existe el triángulo?',
  emoji: '🧩',
  color: '#ef4444',
  description: 'Con estos tres palitos, ¿se puede armar un triángulo? Desigualdad triangular.',
  theory: `
    <h3>Desigualdad triangular</h3>
    <p>Tres segmentos forman un triángulo solo si <b>cada lado es menor que la suma de los otros dos</b>.</p>
    <p class="formula">a + b > c &nbsp; · &nbsp; a + c > b &nbsp; · &nbsp; b + c > a</p>
    <p>Basta con revisar el <b>lado mayor</b>: si es menor que la suma de los otros dos, ¡sí existe!</p>
    <p class="tip">💡 Si la suma es exactamente igual al lado mayor, los palitos quedan "aplastados" en una recta: no hay triángulo.</p>`,
  generate(level) {
    const a = randInt(2, 10 + level);
    const b = randInt(2, 10 + level);
    const ok = Math.random() < 0.5;
    const c = ok ? randInt(Math.abs(a - b) + 1, a + b - 1) : a + b + randInt(level >= 4 ? 0 : 1, 4);
    const lens = shuffle([a, b, c]);
    const sorted = [...lens].sort((x, y) => x - y);
    const [s1, s2, big] = sorted;
    const sum = s1 + s2;
    const rel = sum > big ? '>' : sum === big ? '=' : '<';
    return {
      prompt: `¿Se puede formar un triángulo con palitos de <b>${lens.join(' cm, ')} cm</b>?`,
      figure: sticksSVG(lens),
      kind: 'options',
      options: [YES, NO],
      answer: ok ? YES : NO,
      explanation: `El lado mayor es ${big} cm. Sumamos los otros dos: <span class="formula">${s1} + ${s2} = ${sum} ${rel} ${big}</span><br>${
        ok ? '✅ La suma es mayor que el lado mayor: <b>sí existe</b>.' : '❌ La suma no supera al lado mayor: <b>no existe</b>.'
      }`,
    };
  },
};

export const MODES: Mode[] = [classify, missingAngle, pythagoras, areaMode, existence];
