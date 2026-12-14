// Guarda récords y logros en el navegador (localStorage)

interface SaveData {
  best: Record<string, number>;
  stars: Record<string, number>;
  lab: string[];
  sound: boolean;
}

const KEY = 'triangulandia-v1';
const empty = (): SaveData => ({ best: {}, stars: {}, lab: [], sound: true });

function load(): SaveData {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? { ...empty(), ...JSON.parse(raw) } : empty();
  } catch {
    return empty();
  }
}

let data = load();

function save(): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    /* sin almacenamiento disponible: se ignora */
  }
}

export const store = {
  get: () => data,
  /** Registra un resultado. Devuelve true si es un nuevo récord. */
  record(mode: string, score: number, stars: number): boolean {
    const isBest = score > (data.best[mode] ?? 0);
    if (isBest) data.best[mode] = score;
    data.stars[mode] = Math.max(stars, data.stars[mode] ?? 0);
    save();
    return isBest;
  },
  completeLab(id: string): void {
    if (!data.lab.includes(id)) {
      data.lab.push(id);
      save();
    }
  },
  toggleSound(): boolean {
    data.sound = !data.sound;
    save();
    return data.sound;
  },
  reset(): void {
    data = empty();
    save();
  },
};
