// Pequeños efectos visuales de celebración

const EMOJIS = ['🎉', '⭐', '🔺', '✨', '📐'];

export function celebrate(count = 14): void {
  for (let i = 0; i < count; i++) {
    const el = document.createElement('span');
    el.className = 'confetti';
    el.textContent = EMOJIS[i % EMOJIS.length];
    el.style.left = `${Math.random() * 100}vw`;
    el.style.animationDelay = `${Math.random() * 0.3}s`;
    el.style.fontSize = `${18 + Math.random() * 18}px`;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 1800);
  }
}

export function floatText(anchor: HTMLElement, text: string): void {
  const r = anchor.getBoundingClientRect();
  const el = document.createElement('span');
  el.className = 'float-text';
  el.textContent = text;
  el.style.left = `${r.left + r.width / 2}px`;
  el.style.top = `${r.top + window.scrollY}px`;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 1000);
}
