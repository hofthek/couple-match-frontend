import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Check, Flame, Loader2, Lock, Star, Trophy, Undo2 } from 'lucide-react';
import api from '../api/client';
import ApiErrorBlock from '../components/ApiErrorBlock';
import LoadingSkeleton from '../components/LoadingSkeleton';
import { useToast } from '../components/useToast';
import './Challenges.css';

const dayFormat = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long' });

function weekLabel(data) {
  if (!data?.week_start) return '';
  const start = new Date(`${data.week_start}T12:00:00`);
  const end = new Date(`${data.week_end}T12:00:00`);
  return `Du ${dayFormat.format(start)} au ${dayFormat.format(end)}`;
}

function ChallengeCard({ challenge, busy, onToggle, bonus = false }) {
  const status = challenge.done_together
    ? { label: 'Relevé ensemble !', tone: 'is-done' }
    : challenge.done_by_me
      ? { label: 'En attente de votre partenaire', tone: 'is-waiting' }
      : challenge.done_by_partner
        ? { label: 'Votre partenaire l\'a fait', tone: 'is-partner' }
        : null;

  return (
    <motion.article
      className={`card challenge-card ${bonus ? 'challenge-card--bonus' : ''} ${challenge.done_together ? 'is-complete' : ''}`}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
    >
      <div className="challenge-card__top">
        <span className="badge challenge-card__category">
          {bonus && <Star size={12} />} {challenge.category_label}
        </span>
        {status && <span className={`challenge-card__status ${status.tone}`}>{status.label}</span>}
      </div>
      <h2>{challenge.title}</h2>
      {challenge.locked ? (
        <div className="challenge-card__locked">
          <Lock size={16} />
          <p>Défi bonus réservé à Premium.</p>
          <Link to="/app/premium" className="btn btn-ghost btn-sm">Découvrir Premium</Link>
        </div>
      ) : (
        <>
          <p className="challenge-card__desc">{challenge.description}</p>
          <div className="challenge-card__actions">
            {challenge.done_by_me ? (
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => onToggle(challenge, false)} disabled={busy}>
                {busy ? <Loader2 size={14} className="spin" /> : <Undo2 size={14} />} Annuler mon « Fait »
              </button>
            ) : (
              <button type="button" className="btn btn-primary btn-sm" onClick={() => onToggle(challenge, true)} disabled={busy}>
                {busy ? <Loader2 size={14} className="spin" /> : <Check size={14} />} C'est fait !
              </button>
            )}
          </div>
        </>
      )}
    </motion.article>
  );
}

// Défis de couple : un défi par semaine pour le duo, deux défis bonus (Premium quand la formule est active).
// Un défi est relevé quand les deux membres ont appuyé sur « C'est fait ! ».
export default function Challenges() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);
  const toast = useToast();

  const load = useCallback(() => {
    setError('');
    api.get('/challenges')
      .then((r) => setData(r.data?.data ?? null))
      .catch((e) => setError(e.response?.data?.message || 'Impossible de charger les défis.'));
  }, []);

  useEffect(() => {
    document.title = 'Défis de couple — CoupleMatch';
    load();
    return () => { document.title = 'CoupleMatch'; };
  }, [load]);

  async function toggle(challenge, done) {
    setBusyId(challenge.id);
    try {
      const r = done
        ? await api.post(`/challenges/${challenge.id}/done`)
        : await api.delete(`/challenges/${challenge.id}/done`);
      const next = r.data?.data;
      setData(next);
      const updated = [next?.main, ...(next?.bonus ?? [])].find((c) => c?.id === challenge.id);
      if (done) toast.success(updated?.done_together ? 'Défi relevé ensemble, bravo !' : 'Noté ! Votre partenaire n\'a plus qu\'à le faire.');
    } catch (e) {
      toast.error(e.response?.data?.message || 'Action impossible.');
      if (e.response?.status === 404) load();
    } finally {
      setBusyId(null);
    }
  }

  const head = (
    <header className="challenges-head">
      <h1 className="display challenges-title">Défis de couple</h1>
      <p>{data?.available ? weekLabel(data) : 'Un petit défi chaque semaine, à relever à deux.'}</p>
    </header>
  );

  if (error) {
    return (
      <div className="challenges">
        {head}
        <ApiErrorBlock message={error} onRetry={load} backTo="/app" backLabel="Accueil" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="challenges">
        {head}
        <LoadingSkeleton variant="cards" />
      </div>
    );
  }

  if (!data.available) {
    return (
      <div className="challenges">
        {head}
        <div className="challenges-empty">
          <span className="challenges-empty__icon"><Trophy size={28} /></span>
          <h2>Les défis se relèvent à deux</h2>
          <p>Invitez votre partenaire à rejoindre votre duo pour recevoir votre premier défi.</p>
          <Link to="/app" className="btn btn-primary">Inviter mon partenaire</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="challenges">
      {head}

      <div className="challenges-stats">
        <div className="challenges-stat">
          <Flame size={18} />
          <strong>{data.streak}</strong>
          <span>{data.streak > 1 ? 'semaines d\'affilée' : 'semaine d\'affilée'}</span>
        </div>
        <div className="challenges-stat">
          <Trophy size={18} />
          <strong>{data.completed_weeks}</strong>
          <span>{data.completed_weeks > 1 ? 'semaines relevées' : 'semaine relevée'}</span>
        </div>
      </div>

      {data.main && (
        <section className="challenges-section">
          <h2 className="challenges-section__title">Le défi de la semaine</h2>
          <ChallengeCard challenge={data.main} busy={busyId === data.main.id} onToggle={toggle} />
        </section>
      )}

      {data.bonus?.length > 0 && (
        <section className="challenges-section">
          <h2 className="challenges-section__title">
            Défis bonus {data.premium_enabled && <span className="challenges-premium"><Star size={12} /> Premium</span>}
          </h2>
          <div className="challenges-bonus">
            {data.bonus.map((c) => (
              <ChallengeCard key={c.id} challenge={c} bonus busy={busyId === c.id} onToggle={toggle} />
            ))}
          </div>
        </section>
      )}

      <p className="challenges-note">Un nouveau défi arrive chaque lundi. Les défis non relevés ne comptent pas contre vous.</p>
    </div>
  );
}
