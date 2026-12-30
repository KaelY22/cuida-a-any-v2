function showUpdateToast(worker: ServiceWorker): void {
  if (document.getElementById('update-toast')) return;
  const toast = document.createElement('div');
  toast.id = 'update-toast';
  toast.className = 'update-toast';
  const text = document.createElement('span');
  text.className = 'update-toast__text';
  text.textContent = 'Nueva versión disponible';
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'update-toast__btn';
  button.textContent = 'Actualizar';
  button.addEventListener('click', () => {
    worker.postMessage('skip-waiting');
    window.setTimeout(() => window.location.reload(), 1500);
  });
  toast.append(text, button);
  (document.getElementById('app') ?? document.body).append(toast);
}

export function registerPwa(): void {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  window.addEventListener('load', () => {
    const hadController = !!navigator.serviceWorker.controller;
    navigator.serviceWorker
      .register(`${import.meta.env.BASE_URL}sw.js`)
      .then((registration) => {
        let refreshing = false;
        navigator.serviceWorker.addEventListener('controllerchange', () => {
          if (!hadController || refreshing) return;
          refreshing = true;
          window.location.reload();
        });
        if (registration.waiting && navigator.serviceWorker.controller) {
          showUpdateToast(registration.waiting);
        }
        registration.addEventListener('updatefound', () => {
          const installing = registration.installing;
          if (!installing) return;
          installing.addEventListener('statechange', () => {
            if (installing.state === 'installed' && navigator.serviceWorker.controller) {
              showUpdateToast(installing);
            }
          });
        });
      })
      .catch((error: unknown) => {
        console.warn('[pwa] no se pudo registrar el service worker', error);
      });
  });
}
