import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Feather, Heart, Eye, Lightbulb, Users, Loader2, RefreshCw } from 'lucide-react';
import api from '../api/client';
import { pillarLabel } from '../lib/pillars';
import './PortraitCard.css';

const PILLARS = ['emotion', 'values', 'vision', 'lifestyle'];
const POLL_MS = 4000;
const MAX_POLLS = 15;

/**
 * Portrait personnel tiré du profil solo. L'analyse fixe s'affiche tout de suite ; quand la
 * version écrite par l'IA est en préparation, la carte se met à jour d'elle-même.
 */
export default function PortraitCard() {
  const [portrait, setPortrait] = useState(null);
  const [error, setError] = useState(false);
  // Chaque valeur relance une lecture : au chargement, puis tant que la version IA se prépare.
  const [round, setRound] = useState(0);

  useEffect(() => {
    let cancelled = false;
    let timer;
    api.get('/profile/portrait')
      .then(({ data }) => {
        if (cancelled) return;
        setPortrait(data.data);
        setError(false);
        if (data.data?.pending && round < MAX_POLLS) {
          timer = setTimeout(() => setRound((r) => r + 1), POLL_MS);
        }
      })
      .catch(() => { if (!cancelled) setError(true); });
    return () => { cancelled = true; clearTimeout(timer); };
  }, [round]);

  const retry = () => setRound((r) => r + 1);

  if (error && !portrait) {
    return (
      <section className="card portrait portrait--error">
        <p>Impossible d'afficher votre portrait pour le moment.</p>
        <button type="button" className="btn btn-ghost btn-sm" onClick={retry}>
          <RefreshCw size={14} /> Réessayer
        </button>
      </section>
    );
  }
  if (!portrait) {
    return (
      <section className="card portrait portrait--loading" aria-busy="true">
        <Loader2 size={16} className="spin" /> Préparation de votre portrait…
      </section>
    );
  }
  if (!portrait.available) return null;

  const { content, source, pending } = portrait;
  const waiting = pending && round < MAX_POLLS;

  return (
    <motion.section
      className="card portrait"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      aria-labelledby="portrait-title"
    >
      <header className="portrait__head">
        <span className="badge"><Feather size={12} /> Votre portrait</span>
        <span className="portrait__source" aria-live="polite">
          {waiting
            ? <><Loader2 size={12} className="spin" /> Version détaillée en cours d'écriture…</>
            : source === 'ai' ? 'Écrit par l\'IA à partir de vos réponses' : 'Analyse de vos réponses'}
        </span>
      </header>

      <h2 id="portrait-title" className="portrait__title">{content.title}</h2>
      <p className="portrait__summary">{content.summary}</p>

      <div className="portrait__pillars">
        {PILLARS.filter((p) => content.pillars?.[p]).map((p) => (
          <div key={p} className="portrait__pillar">
            <h3>{pillarLabel(p)}</h3>
            <p>{content.pillars[p]}</p>
          </div>
        ))}
      </div>

      <div className="portrait__lists">
        <PortraitList icon={<Heart size={15} />} title="Vos forces en couple" items={content.strengths} tone="strength" />
        <PortraitList icon={<Eye size={15} />} title="Points de vigilance" items={content.watchouts} tone="watch" />
        <PortraitList icon={<Lightbulb size={15} />} title="À essayer cette semaine" items={content.advice} tone="advice" />
      </div>

      {content.ideal_partner && (
        <div className="portrait__partner">
          <Users size={16} />
          <p>{content.ideal_partner}</p>
        </div>
      )}

      <p className="portrait__note">
        Un portrait pour mieux vous connaître, pas un verdict. Il change si vous modifiez vos réponses.
      </p>
    </motion.section>
  );
}

function PortraitList({ icon, title, items, tone }) {
  if (!items?.length) return null;
  return (
    <div className={`portrait__list portrait__list--${tone}`}>
      <h3>{icon} {title}</h3>
      <ul>
        {items.map((item) => <li key={item}>{item}</li>)}
      </ul>
    </div>
  );
}
