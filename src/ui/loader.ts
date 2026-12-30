export function setLoaderProgress(value: number): void {
  const clamped = Math.min(1, Math.max(0, value));
  const bar = document.getElementById('loader-bar');
  if (bar) bar.style.width = `${Math.round(clamped * 100)}%`;
  document.getElementById('loader')?.classList.toggle('is-ready', clamped >= 1);
}

export function finishLoader(): void {
  setLoaderProgress(1);
  const root = document.getElementById('loader');
  if (!root) return;
  root.classList.add('is-done');
  window.setTimeout(() => root.remove(), 420);
}
