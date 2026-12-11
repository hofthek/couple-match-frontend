import { useEffect, useState } from 'react';
import api from '../api/client';

// État Premium du compte (GET /premium), gardé en mémoire le temps de la session.
// Tant que la formule est désactivée côté serveur : enabled=false et active=true (tout est gratuit).
let cache = null;
let pending = null;
const listeners = new Set();

function publish(value) {
  cache = value;
  listeners.forEach((fn) => fn(value));
}

export function refreshPremium() {
  pending = api.get('/premium')
    .then((r) => { publish(r.data?.data ?? null); return cache; })
    .catch(() => cache)
    .finally(() => { pending = null; });
  return pending;
}

export function setPremium(value) {
  publish(value);
}

export function resetPremium() {
  cache = null;
}

export function formatPrice(amount, currency = 'XOF') {
  const value = new Intl.NumberFormat('fr-FR').format(amount ?? 0);
  return currency === 'XOF' ? `${value} FCFA` : `${value} ${currency}`;
}

export function usePremium() {
  const [premium, setState] = useState(cache);

  useEffect(() => {
    listeners.add(setState);
    if (!cache && !pending) refreshPremium();
    return () => listeners.delete(setState);
  }, []);

  return premium;
}
