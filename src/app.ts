// Interfaz principal: menú, partidas y resultados
import { MODES, Mode, Question } from './questions';
import { Lab, LAB_TOTAL } from './lab';
import { store } from './storage';
import { sfx } from './sound';
import { celebrate, floatText } from './effects';

const ROUND = 10;
const LIVES = 3;

interface RoundState {
  i: number;
  lives: number;
  score: number;
  streak: number;
  bestStreak: number;
  correct: number;
}

const starsFor = (correct: number) => (correct >= 9 ? 3 : correct >= 7 ? 2 : correct >= 5 ? 1 : 0);
const starStr = (n: number) => '★'.repeat(n) + '☆'.repeat(3 - n);

export class App {
  constructor(private root: HTMLElement) {}

  // ---------- MENÚ ----------
  home(): void {
    const d = store.get();
    const totalStars = MODES.reduce((s, m) => s + (d.stars[m.id] ?? 0), 0);
    this.root.innerHTML = `
      <div class="screen home">
        <header class="hero">
          <div class="logo">🔺</div>
          <h1>Triangulandia</h1>
          <p>Aprende todo sobre los triángulos… ¡jugando! BY JEAN CARLO VILCA JARA</p>
          <div class="hero-stats">
            <span>⭐ ${totalStars} / ${MODES.length * 3} estrellas</span>
            <span>🧪 ${d.lab.length} / ${LAB_TOTAL} retos</span>
            <button class="btn ghost small" id="sound">${d.sound ? '🔊' : '🔇'}</button>
          </div>
        </header>
        <div class="modes">
          ${MODES.map(
            (m) => `
            <button class="mode-card" data-id="${m.id}" style="--c:${m.color}">
              <span class="mode-emoji">${m.emoji}</span>
              <span class="mode-title">${m.title}</span>
              <span class="mode-desc">${m.description}</span>
              <span class="mode-foot">
                <span class="stars">${starStr(d.stars[m.id] ?? 0)}</span>
                <span>Récord: ${d.best[m.id] ?? 0}</span>
              </span>
            </button>`,
          ).join('')}
          <button class="mode-card lab-card" id="lab" style="--c:#0ea5e9">
            <span class="mode-emoji">🧪</span>
            <span class="mode-title">Laboratorio</span>
            <span class="mode-desc">Arrastra los vértices, observa cómo cambian lados y ángulos, y cumple los retos.</span>
            <span class="mode-foot"><span>✅ ${d.lab.length} / ${LAB_TOTAL} retos</span></span>
          </button>
        </div>
        <footer class="foot">
          <button class="link" id="reset">Borrar progreso</button>
        </footer>
      </div>`;

    this.root.querySelectorAll<HTMLButtonElement>('.mode-card[data-id]').forEach((b) =>
      b.addEventListener('click', () => {
        sfx.click();
        this.intro(MODES.find((m) => m.id === b.dataset.id)!);
      }),
    );
    this.root.querySelector('#lab')!.addEventListener('click', () => {
      sfx.click();
      new Lab(this.root, () => this.home()).render();
    });
    this.root.querySelector('#sound')!.addEventListener('click', () => {
      store.toggleSound();
      this.home();
    });
    this.root.querySelector('#reset')!.addEventListener('click', () => {
      if (confirm('¿Seguro que quieres borrar todas tus estrellas, récords y retos?')) {
        store.reset();
        this.home();
      }
    });
  }

  // ---------- TEORÍA ANTES DE JUGAR ----------
  private intro(mode: Mode): void {
    this.root.innerHTML = `
      <div class="screen" style="--c:${mode.color}">
        <header class="topbar">
          <button class="btn ghost" id="back">← Menú</button>
          <h2>${mode.emoji} ${mode.title}</h2>
          <span></span>
        </header>
        <div class="card theory">
          <h2>📘 Repasa antes de jugar</h2>
          ${mode.theory}
          <div class="rules">
            <span>❓ ${ROUND} preguntas</span>
            <span>❤️ ${LIVES} vidas</span>
            <span>🔥 Racha = puntos extra</span>
          </div>
          <button class="btn primary big" id="play">¡A jugar! 🚀</button>
        </div>
      </div>`;
    this.root.querySelector('#back')!.addEventListener('click', () => this.home());
    this.root.querySelector('#play')!.addEventListener('click', () => {
      sfx.click();
      this.next(mode, { i: 0, lives: LIVES, score: 0, streak: 0, bestStreak: 0, correct: 0 });
    });
  }

  // ---------- PREGUNTA ----------
  private next(mode: Mode, s: RoundState): void {
    if (s.i >= ROUND || s.lives <= 0) return this.end(mode, s);
    const q = mode.generate(s.i);

    this.root.innerHTML = `
      <div class="screen" style="--c:${mode.color}">
        <header class="topbar">
          <button class="btn ghost" id="back">← Salir</button>
          <h2>${mode.emoji} ${mode.title}</h2>
          <div class="hud">
            <span class="lives">${'❤️'.repeat(s.lives)}${'🤍'.repeat(LIVES - s.lives)}</span>
            <span class="score" id="score">⭐ ${s.score}</span>
            <span class="streak ${s.streak >= 2 ? 'hot' : ''}">🔥 ${s.streak}</span>
          </div>
        </header>
        <div class="progress"><div style="width:${(s.i / ROUND) * 100}%"></div></div>
        <div class="card question">
          <p class="q-num">Pregunta ${s.i + 1} de ${ROUND}</p>
          <p class="prompt">${q.prompt}</p>
          ${q.figure ?? ''}
          <div id="answer"></div>
          <div id="feedback"></div>
        </div>
      </div>`;

    this.root.querySelector('#back')!.addEventListener('click', () => {
      if (confirm('¿Salir de la partida? Perderás el progreso de esta ronda.')) this.home();
    });

    const ans = this.root.querySelector<HTMLDivElement>('#answer')!;
    if (q.kind === 'options') {
      ans.className = `options ${q.options!.length > 3 ? 'grid2' : ''}`;
      ans.innerHTML = q.options!.map((o) => `<button class="btn option">${o}</button>`).join('');
      ans.querySelectorAll<HTMLButtonElement>('.option').forEach((b) =>
        b.addEventListener('click', () => {
          const ok = b.textContent === q.answer;
          ans.querySelectorAll<HTMLButtonElement>('.option').forEach((x) => {
            x.disabled = true;
            if (x.textContent === q.answer) x.classList.add('right');
          });
          if (!ok) b.classList.add('wrong');
          this.resolve(mode, s, q, ok, b);
        }),
      );
    } else {
      ans.className = 'number-input';
      ans.innerHTML = `
        <input type="text" inputmode="decimal" id="num" placeholder="Tu respuesta" autocomplete="off" />
        <span class="unit">${q.unit ?? ''}</span>
        <button class="btn primary" id="check">Comprobar ✔</button>`;
      const input = ans.querySelector<HTMLInputElement>('#num')!;
      const btn = ans.querySelector<HTMLButtonElement>('#check')!;
      input.focus();
      const submit = () => {
        const v = Number(input.value.trim().replace(',', '.'));
        if (input.value.trim() === '' || Number.isNaN(v)) {
          input.classList.remove('shake');
          void input.offsetWidth;
          input.classList.add('shake');
          return;
        }
        const ok = Math.abs(v - Number(q.answer)) <= (q.tolerance ?? 0.001);
        input.disabled = true;
        btn.disabled = true;
        input.classList.add(ok ? 'right' : 'wrong');
        this.resolve(mode, s, q, ok, btn);
      };
      btn.addEventListener('click', submit);
      input.addEventListener('keydown', (e) => e.key === 'Enter' && submit());
    }
  }

  // ---------- RETROALIMENTACIÓN ----------
  private resolve(mode: Mode, s: RoundState, q: Question, ok: boolean, anchor: HTMLElement): void {
    let gained = 0;
    if (ok) {
      s.streak++;
      s.bestStreak = Math.max(s.bestStreak, s.streak);
      s.correct++;
      gained = 10 + Math.min(10, (s.streak - 1) * 2);
      s.score += gained;
      sfx.correct();
      floatText(anchor, `+${gained}`);
      if (s.streak > 0 && s.streak % 3 === 0) celebrate(8);
    } else {
      s.streak = 0;
      s.lives--;
      sfx.wrong();
    }
    s.i++;

    const scoreEl = this.root.querySelector('#score');
    if (scoreEl) scoreEl.textContent = `⭐ ${s.score}`;

    const answerText = typeof q.answer === 'number' ? `${q.answer} ${q.unit ?? ''}` : q.answer;
    const fb = this.root.querySelector<HTMLDivElement>('#feedback')!;
    const last = s.i >= ROUND || s.lives <= 0;
    fb.innerHTML = `
      <div class="feedback ${ok ? 'ok' : 'bad'}">
        <p class="fb-title">${
          ok
            ? `${pickOne(['¡Correcto!', '¡Excelente!', '¡Muy bien!', '¡Genial!'])} +${gained} ${s.streak >= 3 ? `· ¡Racha de ${s.streak}! 🔥` : ''}`
            : `Casi… La respuesta correcta es <b>${answerText}</b>`
        }</p>
        <p class="fb-exp">${q.explanation}</p>
        <button class="btn primary" id="nextBtn">${last ? 'Ver resultados 🏁' : 'Siguiente →'}</button>
      </div>`;
    const nb = fb.querySelector<HTMLButtonElement>('#nextBtn')!;
    nb.focus();
    nb.addEventListener('click', () => this.next(mode, s));
  }

  // ---------- RESULTADOS ----------
  private end(mode: Mode, s: RoundState): void {
    const stars = s.lives > 0 ? starsFor(s.correct) : Math.min(1, starsFor(s.correct));
    const isBest = store.record(mode.id, s.score, stars);
    if (stars >= 2 || isBest) {
      sfx.win();
      celebrate();
    }
    const msg =
      s.lives <= 0
        ? '¡Te quedaste sin vidas! Repasa la teoría e inténtalo otra vez 💪'
        : stars === 3
          ? '¡Eres un maestro de los triángulos! 🏆'
          : stars === 2
            ? '¡Muy buen trabajo! Ya casi lo dominas.'
            : stars === 1
              ? 'Bien, pero puedes mejorar. ¡Sigue practicando!'
              : 'Repasa la teoría y vuelve a intentarlo 💪';

    this.root.innerHTML = `
      <div class="screen" style="--c:${mode.color}">
        <div class="card result">
          <h2>${mode.emoji} ${mode.title}</h2>
          <div class="big-stars">${starStr(stars)}</div>
          <p class="msg">${msg}</p>
          <div class="result-stats">
            <div><b>${s.score}</b><span>puntos</span></div>
            <div><b>${s.correct}/${s.i}</b><span>aciertos</span></div>
            <div><b>${s.bestStreak}</b><span>mejor racha</span></div>
          </div>
          ${isBest ? '<p class="record">🎉 ¡Nuevo récord!</p>' : ''}
          <div class="row">
            <button class="btn primary" id="again">Jugar otra vez 🔁</button>
            <button class="btn ghost" id="menu">Menú</button>
          </div>
        </div>
      </div>`;
    this.root.querySelector('#again')!.addEventListener('click', () => this.intro(mode));
    this.root.querySelector('#menu')!.addEventListener('click', () => this.home());
  }
}

function pickOne<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}
