import { startTabLock, takeOver } from '../core/tabLock';

export function mountTabLock(): void {
  const root = document.createElement('div');
  root.className = 'tab-lock';
  root.hidden = true;
  root.innerHTML = `
    <div class="tab-lock__card" role="alertdialog" aria-modal="true" aria-labelledby="tab-lock-title">
      <h2 class="tab-lock__title" id="tab-lock-title">Cuida a Any ya está abierta</h2>
      <p class="tab-lock__text">Otra pestaña está cuidando a Any ahora. Si sigues aquí, esa pestaña dejará de guardar tu partida.</p>
      <button class="tab-lock__btn" type="button">Usar aquí</button>
    </div>
  `;
  const button = root.querySelector<HTMLButtonElement>('.tab-lock__btn');
  button?.addEventListener('click', () => takeOver());
  document.getElementById('app')?.append(root);
  const owned = startTabLock(() => {
    root.hidden = false;
  });
  if (!owned) root.hidden = false;
}
