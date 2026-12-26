export interface Sheet {
  root: HTMLElement;
  panel: HTMLElement;
  body: HTMLElement;
  open(): void;
  close(): void;
  toggle(): void;
  isOpen(): boolean;
}

const CLOSE_MS = 200;

export function createSheet(options: { title: string; className?: string }): Sheet {
  const root = document.createElement('div');
  root.className = `sheet${options.className ? ` ${options.className}` : ''}`;
  root.hidden = true;

  const panel = document.createElement('div');
  panel.className = 'sheet__panel';
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', options.title);

  const header = document.createElement('header');
  header.className = 'sheet__header';

  const title = document.createElement('h2');
  title.className = 'sheet__title';
  title.textContent = options.title;

  const closeButton = document.createElement('button');
  closeButton.type = 'button';
  closeButton.className = 'sheet__close';
  closeButton.setAttribute('aria-label', 'Cerrar');
  closeButton.innerHTML =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';

  header.append(title, closeButton);

  const body = document.createElement('div');
  body.className = 'sheet__body';

  panel.append(header, body);
  root.append(panel);
  (document.getElementById('app') ?? document.body).append(root);

  let open = false;
  let hideTimer = 0;

  const sheet: Sheet = {
    root,
    panel,
    body,
    open(): void {
      if (open) return;
      open = true;
      window.clearTimeout(hideTimer);
      root.hidden = false;
      window.requestAnimationFrame(() => {
        if (open) root.classList.add('is-open');
      });
    },
    close(): void {
      if (!open) return;
      open = false;
      root.classList.remove('is-open');
      hideTimer = window.setTimeout(() => {
        if (!open) root.hidden = true;
      }, CLOSE_MS);
    },
    toggle(): void {
      if (open) sheet.close();
      else sheet.open();
    },
    isOpen(): boolean {
      return open;
    },
  };

  closeButton.addEventListener('click', () => sheet.close());
  root.addEventListener('pointerdown', (event) => {
    if (event.target === root) sheet.close();
  });
  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && sheet.isOpen()) sheet.close();
  });

  return sheet;
}
