import api from '../api/client';

// Notifications push de cet appareil (nouveaux messages des Rencontres).

const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent)
  || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isStandalone = () => window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone === true;

export function pushSupported() {
  return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
}

function urlBase64ToUint8Array(base64) {
  const padding = '='.repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + padding).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

async function registration() {
  // Attente bornée : sans service worker (développement), on ne reste pas bloqué.
  return Promise.race([
    navigator.serviceWorker.ready,
    new Promise((resolve) => setTimeout(() => resolve(null), 4000)),
  ]);
}

/**
 * État pour l'interface :
 * 'unavailable' (serveur sans clés), 'ios-install' (iPhone : installer l'app d'abord),
 * 'unsupported', 'denied', 'off', 'on'.
 */
export async function getPushState() {
  if (!pushSupported()) return isIOS() && !isStandalone() ? 'ios-install' : 'unsupported';
  try {
    const { data } = await api.get('/push/config');
    if (!data.data.enabled) return 'unavailable';
  } catch {
    return 'unavailable';
  }
  if (Notification.permission === 'denied') return 'denied';
  const reg = await registration();
  if (!reg) return 'unsupported';
  const sub = await reg.pushManager.getSubscription();
  if (sub && Notification.permission === 'granted') {
    // Rattache l'abonnement au compte connecté (utile après un changement de compte).
    await sendToServer(sub).catch(() => {});
    return 'on';
  }
  return 'off';
}

async function sendToServer(sub) {
  const json = sub.toJSON();
  await api.post('/push/subscriptions', {
    endpoint: json.endpoint,
    keys: json.keys,
    content_encoding: (PushManager.supportedContentEncodings || ['aes128gcm'])[0] || 'aes128gcm',
  });
}

/** À appeler depuis un clic : le navigateur demande la permission. */
export async function enablePush() {
  const permission = await Notification.requestPermission();
  if (permission !== 'granted') return permission === 'denied' ? 'denied' : 'off';

  const { data } = await api.get('/push/config');
  const reg = await registration();
  if (!reg || !data.data.public_key) return 'unsupported';

  let sub = await reg.pushManager.getSubscription();
  if (!sub) {
    sub = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(data.data.public_key),
    });
  }
  await sendToServer(sub);
  return 'on';
}

export async function disablePush({ server = true } = {}) {
  if (!pushSupported()) return 'unsupported';
  const reg = await registration();
  const sub = reg && await reg.pushManager.getSubscription();
  if (!sub) return 'off';
  if (server) {
    await api.delete('/push/subscriptions', { data: { endpoint: sub.endpoint } }).catch(() => {});
  }
  await sub.unsubscribe().catch(() => {});
  return 'off';
}
