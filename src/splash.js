// Retire l'écran de démarrage d'index.html (#splash) quand l'application est prête.
// Il reste au moins MIN_VISIBLE_MS depuis l'ouverture pour que l'animation se voie,
// même quand tout est déjà en cache et que l'application démarre instantanément.
const MIN_VISIBLE_MS = 1300;
const FADE_MS = 450;

let done = false;

export function hideSplash() {
  if (done) return;
  done = true;

  const root = document.documentElement;
  const el = document.getElementById('splash');
  if (!el || !root.classList.contains('splash-on')) {
    el?.remove();
    return;
  }

  // performance.now() compte depuis le début de la navigation.
  const wait = Math.max(0, MIN_VISIBLE_MS - performance.now());
  setTimeout(() => {
    el.classList.add('is-leaving');
    setTimeout(() => {
      root.classList.remove('splash-on');
      el.remove();
    }, FADE_MS);
  }, wait);
}
