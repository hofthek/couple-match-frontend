import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Heart, ArrowLeft, ArrowRight, Loader2, ShieldCheck, Sparkles } from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import './Join.css';

// Page ouverte depuis le lien « Sommes-nous compatibles ? » d'une autre personne.
export default function CompatibilityInvite() {
  const { token } = useParams();
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [owner, setOwner] = useState(null);
  const [state, setState] = useState('loading'); // loading | ready | invalid
  const [comparing, setComparing] = useState(false);
  const [error, setError] = useState('');

  const here = `/c/${token}`;

  useEffect(() => {
    document.title = 'Sommes-nous compatibles ? — CoupleMatch';
    api.get(`/links/${token}`)
      .then(({ data }) => { setOwner(data.data.owner_first_name); setState('ready'); })
      .catch(() => setState('invalid'));
  }, [token]);

  async function compare() {
    setComparing(true);
    setError('');
    try {
      const { data } = await api.post(`/links/${token}/compare`);
      navigate(`/app/result/${data.data.session_id}`, { replace: true });
    } catch (e) {
      if (e.response?.data?.errors?.code === 'profile_required') {
        navigate(`/app/profile/test?link=${token}`);
        return;
      }
      setError(e.response?.data?.message || 'La comparaison a échoué. Réessayez.');
      setComparing(false);
    }
  }

  return (
    <div className="join-page">
      <Link to="/" className="auth-brand">
        <span className="auth-brand__mark"><Heart size={14} fill="currentColor" /></span>
        CoupleMatch
      </Link>

      <motion.div
        className="join-card"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        {state === 'loading' && <p><Loader2 size={18} className="spin" /> Chargement…</p>}

        {state === 'invalid' && (
          <>
            <h1>Lien expiré</h1>
            <p>Ce lien n'existe pas ou a été désactivé. Demandez à la personne de vous en envoyer un nouveau.</p>
            <Link to="/" className="btn btn-primary">Découvrir CoupleMatch</Link>
          </>
        )}

        {state === 'ready' && (
          <>
            <span className="join-icon"><Sparkles size={28} /></span>
            <h1>{owner} vous invite</h1>
            <p>à découvrir si vous êtes compatibles.</p>

            <ol className="invite-steps">
              <li><strong>Vous répondez</strong> au test de votre côté (≈ 8 min), si ce n'est pas déjà fait.</li>
              <li><strong>Votre profil est comparé</strong> à celui de {owner}.</li>
              <li><strong>Vous voyez tous les deux</strong> votre score, vos points d'accord et les sujets à aborder.</li>
            </ol>

            <p className="invite-privacy">
              <ShieldCheck size={14} />
              <span>Personne ne voit le détail de vos réponses. Vous pourrez aussi passer le test sans donner suite.</span>
            </p>

            {error && <p className="dashboard-inline-error">{error}</p>}

            <div className="join-actions">
              {isAuthenticated ? (
                <button type="button" className="btn btn-primary btn-lg" onClick={compare} disabled={comparing}>
                  {comparing ? <><Loader2 size={18} className="spin" /> Comparaison…</> : <>Découvrir notre compatibilité <ArrowRight size={18} /></>}
                </button>
              ) : (
                <>
                  <Link to={`/register?redirect=${encodeURIComponent(here)}`} className="btn btn-primary btn-lg">
                    Créer un compte
                  </Link>
                  <Link to={`/login?redirect=${encodeURIComponent(here)}`} className="btn btn-outline btn-lg">
                    J'ai déjà un compte
                  </Link>
                </>
              )}
            </div>
          </>
        )}
      </motion.div>

      <p className="join-back">
        <Link to="/"><ArrowLeft size={14} /> Retour à l'accueil</Link>
      </p>
    </div>
  );
}
