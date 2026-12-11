import { useEffect, useState } from 'react';
import { Bell, BellOff, BellRing, Loader2, Share } from 'lucide-react';
import { disablePush, enablePush, getPushState } from '../pwa/push';
import { useToast } from './useToast';
import './PushToggle.css';

const TEXT = {
  off: 'Recevez une notification quand votre partenaire vous rejoint, pour la question du jour, les réponses du coach, vos nouveaux résultats, les messages de l\'équipe et les Rencontres, même application fermée.',
  on: 'Vous êtes prévenu·e sur cet appareil de l\'arrivée de votre partenaire, de la question du jour, des réponses du coach, de vos nouveaux résultats, des messages de l\'équipe et des Rencontres. Le contenu des messages n\'apparaît jamais dans la notification.',
  denied: 'Les notifications sont bloquées pour ce site. Autorisez-les dans les réglages du navigateur, puis revenez ici.',
  'ios-install': 'Sur iPhone, ajoutez d\'abord CoupleMatch à l\'écran d\'accueil (bouton Partager, puis « Sur l\'écran d\'accueil »), puis ouvrez l\'application depuis son icône.',
};

// Activer ou couper les notifications push (question du jour, coach, résultats, équipe, Rencontres), pour cet appareil.
// compact : n'affiche rien quand c'est déjà activé (bandeau d'incitation).
export default function PushToggle({ compact = false }) {
  const toast = useToast();
  const [state, setState] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    getPushState().then((s) => { if (alive) setState(s); });
    return () => { alive = false; };
  }, []);

  if (!state || state === 'unavailable' || state === 'unsupported') return null;
  if (compact && state === 'on') return null;

  async function toggle() {
    setBusy(true);
    try {
      const next = state === 'on' ? await disablePush() : await enablePush();
      setState(next);
      if (next === 'on') toast.success('Notifications activées');
      else if (next === 'denied') toast.error('Notifications refusées par le navigateur');
      else if (state === 'on') toast.success('Notifications désactivées');
    } catch {
      toast.error('Impossible de changer les notifications sur cet appareil');
    } finally {
      setBusy(false);
    }
  }

  const Icon = state === 'on' ? BellRing : state === 'denied' ? BellOff : state === 'ios-install' ? Share : Bell;

  return (
    <section className={`card push-toggle push-toggle--${state}`}>
      <span className="push-toggle__icon"><Icon size={18} /></span>
      <div className="push-toggle__body">
        <strong>{state === 'on' ? 'Notifications activées' : 'Notifications'}</strong>
        <p>{TEXT[state]}</p>
      </div>
      {(state === 'off' || state === 'on') && (
        <button type="button" className={`btn btn-sm ${state === 'on' ? 'btn-ghost' : 'btn-primary'}`} onClick={toggle} disabled={busy}>
          {busy && <Loader2 size={14} className="spin" />}
          {state === 'on' ? 'Désactiver' : 'Activer'}
        </button>
      )}
    </section>
  );
}
