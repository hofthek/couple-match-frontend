import { useEffect, useState } from 'react';
import api from '../api/client';

// État des Rencontres partagé par la navigation, l'accueil et les pages : un seul appel à /dating
// à la fois, et chaque abonné reçoit la mise à jour (profil créé, messages lus…).
let current = null;
let pending = null;
const listeners = new Set();

function emit(value) {
  current = value;
  listeners.forEach((fn) => fn(value));
}

export function refreshDatingStatus() {
  if (!localStorage.getItem('token')) return Promise.resolve(null);
  pending ??= api.get('/dating')
    .then(({ data }) => { emit(data.data); return data.data; })
    .catch(() => { emit({ available: false }); return null; })
    .finally(() => { pending = null; });
  return pending;
}

export function resetDatingStatus() {
  current = null;
}

export function useDatingStatus() {
  const [status, setStatus] = useState(current);

  useEffect(() => {
    listeners.add(setStatus);
    if (!current) refreshDatingStatus();
    return () => { listeners.delete(setStatus); };
  }, []);

  return status;
}

export function cityOptions(countries = []) {
  return countries.flatMap((c) => c.cities.map((city) => ({
    value: `${c.code}|${city}`,
    label: city,
    group: c.name,
  })));
}

export const LEVEL_LABELS = {
  strong: 'Très compatibles',
  solid: 'Bien compatibles',
  fragile: 'Des différences à explorer',
  weak: 'Des visions différentes',
};
