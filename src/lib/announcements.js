import { useEffect, useState } from 'react';
import api from '../api/client';

// Messages de l'équipe CoupleMatch, partagés entre la cloche de l'en-tête et la page Messages :
// un seul appel à la fois, et chaque abonné reçoit la mise à jour.
let current = null;
let pending = null;
const listeners = new Set();

function emit(value) {
  current = value;
  listeners.forEach((fn) => fn(value));
}

export function refreshAnnouncements() {
  if (!localStorage.getItem('token')) return Promise.resolve(null);
  pending ??= api.get('/announcements')
    .then(({ data }) => { emit(data.data); return data.data; })
    .catch((err) => { if (!current) emit({ items: [], unread: 0 }); throw err; })
    .finally(() => { pending = null; });
  return pending;
}

/** La liste vient d'être lue : compteur à zéro tout de suite, puis côté serveur. */
export function markAnnouncementsRead() {
  if (!current?.unread) return Promise.resolve();
  emit({ ...current, unread: 0 });
  return api.post('/announcements/read').catch(() => {});
}

export function resetAnnouncements() {
  current = null;
}

export function useAnnouncements() {
  const [state, setState] = useState(current);

  useEffect(() => {
    listeners.add(setState);
    if (!current) refreshAnnouncements().catch(() => {});
    // Retour sur l'application (onglet, appli installée) : un message a pu arriver entre-temps.
    const onVisible = () => {
      if (document.visibilityState === 'visible') refreshAnnouncements().catch(() => {});
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      listeners.delete(setState);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  return state;
}
