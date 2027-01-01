export type ToastKind = 'coin' | 'achievement' | 'info';

const COIN_ICON =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.4"/><path d="M12 7.6l1.3 2.7 3 .4-2.2 2.1.5 3-2.6-1.4-2.6 1.4.5-3-2.2-2.1 3-.4z"/></svg>';
const TROPHY_ICON =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 4h8v4.4a4 4 0 0 1-8 0z"/><path d="M8 5.6H5.2v1.6A2.8 2.8 0 0 0 8 10M16 5.6h2.8v1.6A2.8 2.8 0 0 1 16 10"/><path d="M12 12.5V16M8.6 20h6.8M9.6 16h4.8l.5 4H9.1z"/></svg>';

const DURATION_MS = 2600;
const MAX_TOASTS = 3;

let stack: HTMLDivElement | null = null;

function ensureStack(): HTMLDivElement {
  if (stack) return stack;
  stack = document.createElement('div');
  stack.className = 'toasts';
  stack.setAttribute('role', 'status');
  stack.setAttribute('aria-live', 'polite');
  (document.getElementById('app') ?? document.body).append(stack);
  return stack;
}

export function showToast(message: string, kind: ToastKind = 'info'): void {
  const host = ensureStack();
  while (host.children.length >= MAX_TOASTS) host.firstElementChild?.remove();
  const toast = document.createElement('div');
  toast.className = `toast toast--${kind}`;
  if (kind !== 'info') {
    const icon = document.createElement('span');
    icon.className = 'toast__icon';
    icon.innerHTML = kind === 'coin' ? COIN_ICON : TROPHY_ICON;
    toast.append(icon);
  }
  const text = document.createElement('span');
  text.className = 'toast__text';
  text.textContent = message;
  toast.append(text);
  host.append(toast);
  window.requestAnimationFrame(() => toast.classList.add('is-in'));
  window.setTimeout(() => {
    toast.classList.remove('is-in');
    toast.classList.add('is-out');
    window.setTimeout(() => toast.remove(), 260);
  }, DURATION_MS);
}
