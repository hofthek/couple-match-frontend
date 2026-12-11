import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, Flame, Trophy } from 'lucide-react';
import api from '../api/client';
import '../pages/Challenges.css';

// Encart « Défi de la semaine » de l'accueil (duo complet seulement).
export default function ChallengeTeaser() {
  const [data, setData] = useState(null);

  useEffect(() => {
    let alive = true;
    api.get('/challenges')
      .then((r) => { if (alive) setData(r.data?.data ?? null); })
      .catch(() => {});
    return () => { alive = false; };
  }, []);

  if (!data?.available || !data.main) return null;
  const main = data.main;

  return (
    <Link to="/app/defis" className="card challenge-teaser">
      <div className="challenge-teaser__head">
        <span className="badge challenge-teaser__badge"><Trophy size={12} /> Défi de la semaine</span>
        {data.streak > 0 && (
          <span className="challenge-teaser__streak"><Flame size={14} /> {data.streak} sem. d'affilée</span>
        )}
      </div>
      <p className="challenge-teaser__title">{main.title}</p>
      <span className="challenge-teaser__cta">
        {main.done_together ? <><Check size={14} /> Relevé ensemble</> : main.done_by_me ? 'En attente de votre partenaire' : 'Voir le défi'}
        <ArrowRight size={14} />
      </span>
    </Link>
  );
}
