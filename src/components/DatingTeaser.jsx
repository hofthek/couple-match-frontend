import { Link } from 'react-router-dom';
import { ArrowRight, HeartHandshake } from 'lucide-react';
import { useDatingStatus } from '../lib/datingStatus';
import './DatingTeaser.css';

// Entrée vers les Rencontres (accueil, profil). Rien tant que la fonctionnalité n'est pas ouverte
// à ce compte, ni pour une personne en couple engagé.
export default function DatingTeaser() {
  const status = useDatingStatus();
  if (!status?.available || (status.eligibility?.in_couple && !status.profile)) return null;

  const unread = status.unread || 0;
  const text = status.profile
    ? (unread > 0 ? `${unread} message${unread > 1 ? 's' : ''} non lu${unread > 1 ? 's' : ''}` : 'Voir vos propositions et vos discussions.')
    : 'Des célibataires de votre ville, classés selon votre compatibilité. Sans photo, la discussion s\'ouvre quand l\'intérêt est réciproque.';

  return (
    <Link to="/app/rencontres" className="card dating-teaser">
      <span className="dating-teaser__icon"><HeartHandshake size={22} /></span>
      <span className="dating-teaser__body">
        <strong>{status.profile ? 'Vos rencontres' : 'Rencontrer des célibataires compatibles'}</strong>
        <span>{text}</span>
      </span>
      <ArrowRight size={18} className="dating-teaser__arrow" />
    </Link>
  );
}
