// Installation de l'application (PWA).
// Chrome / Edge / Android envoient `beforeinstallprompt` très tôt, parfois avant que
// React soit monté : on le capte dès le chargement de ce module (importé par main.jsx).
// Safari iOS n'a pas d'invite : on y explique le geste « Sur l'écran d'accueil ».

let deferredPrompt = null;
const listeners = new Set();

function emit() {
  listeners.forEach((fn) => fn());
}

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    deferredPrompt = event;
    emit();
  });
  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    emit();
  });
}

export function isStandalone() {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.navigator.standalone === true
  );
}

export function isIosSafari() {
  const ua = window.navigator.userAgent;
  const ios = /iPad|iPhone|iPod/.test(ua) || (ua.includes('Macintosh') && navigator.maxTouchPoints > 1);
  // Chrome, Firefox, Edge… sur iOS savent aussi ajouter à l'écran d'accueil depuis iOS 16.4,
  // mais le geste diffère : on ne vise que Safari.
  const otherBrowser = /CriOS|FxiOS|EdgiOS|OPiOS/.test(ua);
  return ios && !otherBrowser;
}

/** 'prompt' (invite native disponible), 'ios' (instructions) ou null (rien à proposer). */
export function getInstallMode() {
  if (isStandalone()) return null;
  if (deferredPrompt) return 'prompt';
  if (isIosSafari()) return 'ios';
  return null;
}

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export async function promptInstall() {
  if (!deferredPrompt) return false;
  const event = deferredPrompt;
  deferredPrompt = null;
  event.prompt();
  const { outcome } = await event.userChoice;
  emit();
  return outcome === 'accepted';
}
