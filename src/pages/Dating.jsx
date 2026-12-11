import { useCallback, useEffect, useState } from 'react';
import { Link, Navigate, NavLink, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight, Heart, HeartHandshake, Loader2, MapPin, MessageCircle, PauseCircle, ShieldAlert, ShieldCheck,
  Sparkles, Trash2, X, EyeOff,
} from 'lucide-react';
import api from '../api/client';
import Avatar from '../components/Avatar';
import LoadingSkeleton from '../components/LoadingSkeleton';
import DatingProfileForm from '../components/DatingProfileForm';
import PushToggle from '../components/PushToggle';
import { useToast } from '../components/useToast';
import { LEVEL_LABELS, refreshDatingStatus, useDatingStatus } from '../lib/datingStatus';
import './Dating.css';

const SAFETY_TIPS = [
  'N\'envoyez jamais d\'argent ni de code reçu par SMS, même pour une urgence.',
  'Gardez la discussion ici tant que vous n\'êtes pas en confiance.',
  'Pour un premier rendez-vous : un lieu public, et un proche prévenu.',
  'Un comportement gênant ? Bloquez ou signalez : la personne ne pourra plus vous écrire.',
];

export default function Dating({ section = 'suggestions' }) {
  const status = useDatingStatus();

  useEffect(() => {
    document.title = 'Rencontres — CoupleMatch';
    return () => { document.title = 'CoupleMatch'; };
  }, []);

  if (!status) return <div className="dating"><LoadingSkeleton /></div>;
  if (!status.available) return <Navigate to="/app" replace />;

  const { eligibility, profile, options } = status;

  return (
    <div className="dating">
      <motion.header className="dating-head" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
        <span className="badge"><HeartHandshake size={12} /> Rencontres</span>
        <h1 className="display dating-title">La <em>compatibilité</em> d'abord</h1>
        <p className="dating-lead">
          Des célibataires de votre ville, classés selon vos réponses au test. Pas de photo : on découvre
          d'abord ce qui compte. La discussion s'ouvre seulement quand l'intérêt est réciproque.
        </p>
        {status.preview && (
          <p className="dating-preview"><EyeOff size={14} /> Aperçu : seuls les administrateurs voient les Rencontres pour l'instant.</p>
        )}
      </motion.header>

      {!eligibility.solo_complete ? (
        <section className="card dating-gate">
          <Sparkles size={22} />
          <div>
            <h2>Passez d'abord le test seul·e</h2>
            <p>Vos réponses servent à calculer votre compatibilité avec chaque profil. Comptez une dizaine de minutes.</p>
          </div>
          <Link to="/app/profile/test" className="btn btn-primary">Commencer <ArrowRight size={16} /></Link>
        </section>
      ) : eligibility.in_couple && !profile ? (
        <section className="card dating-gate">
          <HeartHandshake size={22} />
          <div>
            <h2>Réservé aux célibataires</h2>
            <p>Vous êtes en duo. Les Rencontres s'ouvriront si vous quittez votre duo ou s'il est en phase de découverte.</p>
          </div>
        </section>
      ) : !profile ? (
        <Onboarding options={options} />
      ) : profile.suspended ? (
        <section className="card dating-gate dating-gate--danger">
          <ShieldAlert size={22} />
          <div>
            <h2>Profil suspendu</h2>
            <p>Votre profil de rencontre a été suspendu après un signalement. Il n'est plus proposé et vos discussions sont fermées.</p>
          </div>
        </section>
      ) : (
        <>
          <nav className="dating-tabs" aria-label="Rencontres">
            <NavLink to="/app/rencontres" end className={({ isActive }) => (isActive ? 'is-active' : '')}>Propositions</NavLink>
            <NavLink to="/app/rencontres/discussions" className={({ isActive }) => (isActive ? 'is-active' : '')}>
              Discussions {status.unread > 0 && <span className="dating-tabs__badge" aria-label={`${status.unread} non lus`}>{status.unread}</span>}
            </NavLink>
            <NavLink to="/app/rencontres/profil" className={({ isActive }) => (isActive ? 'is-active' : '')}>Mon profil</NavLink>
          </nav>

          {!profile.visible && section !== 'profile' && (
            <p className="dating-paused">
              <PauseCircle size={16} /> Votre profil est en pause : personne ne le voit. <Link to="/app/rencontres/profil">Le réactiver</Link>
            </p>
          )}

          {section === 'suggestions' && <Suggestions />}
          {section === 'matches' && <Matches />}
          {section === 'profile' && <ProfileSection status={status} />}
        </>
      )}
    </div>
  );
}

function Onboarding({ options }) {
  return (
    <div className="dating-stack">
      <section className="card dating-how">
        <h2>Comment ça marche</h2>
        <ol>
          <li><strong>Votre profil</strong> : prénom, âge, ville et quelques mots. Rien d'autre n'est montré.</li>
          <li><strong>Vos propositions</strong> : des personnes qui correspondent à vos critères, et vous aux leurs, classées par compatibilité.</li>
          <li><strong>Intérêt réciproque</strong> : si vous dites tous les deux « Ça m'intéresse », la discussion s'ouvre et vous voyez votre résultat détaillé.</li>
        </ol>
        <p className="dating-how__safe"><ShieldCheck size={16} /> Personne ne sait que vous avez dit oui, sauf si c'est réciproque.</p>
      </section>
      <DatingProfileForm options={options} profile={null} onSaved={() => refreshDatingStatus()} />
    </div>
  );
}

function Suggestions() {
  const toast = useToast();
  const navigate = useNavigate();
  const [items, setItems] = useState(null);
  const [busy, setBusy] = useState(null);
  const [match, setMatch] = useState(null);

  const load = useCallback(async () => {
    try {
      const { data } = await api.get('/dating/suggestions');
      setItems(data.data);
    } catch (e) {
      toast.error(e.response?.data?.message || 'Impossible de charger les propositions');
      setItems([]);
    }
  }, [toast]);

  useEffect(() => { load(); }, [load]);

  async function decide(item, decision) {
    setBusy(item.id);
    try {
      const { data } = await api.post(`/dating/profiles/${item.id}/${decision}`);
      setItems((list) => list.filter((i) => i.id !== item.id));
      if (data.data.matched) {
        setMatch({ ...item, match_id: data.data.match_id });
        refreshDatingStatus();
      }
    } catch (e) {
      toast.error(e.response?.data?.message || 'Action impossible');
      if (e.response?.status === 404) setItems((list) => list.filter((i) => i.id !== item.id));
    } finally {
      setBusy(null);
    }
  }

  if (!items) return <LoadingSkeleton />;

  return (
    <>
      {items.length === 0 ? (
        <section className="card dating-empty">
          <Heart size={26} />
          <h2>Pas de nouvelle proposition pour l'instant</h2>
          <p>
            De nouveaux célibataires s'inscrivent chaque jour. Élargir la tranche d'âge ou accepter d'autres villes
            vous fera voir plus de profils.
          </p>
          <Link to="/app/rencontres/profil" className="btn btn-outline btn-sm">Ajuster mes critères</Link>
        </section>
      ) : (
        <ul className="dating-grid">
          <AnimatePresence initial={false}>
            {items.map((item) => (
              <motion.li
                key={item.id}
                layout
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96 }}
                className="card dating-card"
              >
                <div className="dating-card__top">
                  <Avatar name={item.first_name} size={52} />
                  <div>
                    <h2>{item.first_name}, {item.age} ans</h2>
                    <p className="dating-card__place"><MapPin size={13} /> {item.city}</p>
                  </div>
                  <div className="dating-card__score" aria-label={`${item.percentage} % de compatibilité`}>
                    <strong>{item.percentage}%</strong>
                    <span>{LEVEL_LABELS[item.level]}</span>
                  </div>
                </div>
                {item.bio && <p className="dating-card__bio">« {item.bio} »</p>}
                {item.strengths.length > 0 && (
                  <p className="dating-card__strengths">
                    En phase sur : {item.strengths.map((s) => `${s.name} (${s.percentage} %)`).join(', ')}
                  </p>
                )}
                <div className="dating-card__actions">
                  <button type="button" className="btn btn-outline" onClick={() => decide(item, 'pass')} disabled={busy === item.id}>
                    <X size={16} /> Passer
                  </button>
                  <button type="button" className="btn btn-primary" onClick={() => decide(item, 'like')} disabled={busy === item.id}>
                    {busy === item.id ? <Loader2 size={16} className="spin" /> : <Heart size={16} />} Ça m'intéresse
                  </button>
                </div>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      )}

      <AnimatePresence>
        {match && (
          <motion.div className="dating-modal" role="dialog" aria-modal="true" aria-labelledby="match-title"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.div className="card dating-modal__box" initial={{ scale: 0.92 }} animate={{ scale: 1 }}>
              <HeartHandshake size={34} className="dating-modal__icon" />
              <h2 id="match-title" className="display">C'est <em>réciproque</em> !</h2>
              <p>{match.first_name} est aussi intéressé·e. Vous êtes compatibles à {match.percentage} %.</p>
              <div className="dating-modal__actions">
                <button type="button" className="btn btn-primary" onClick={() => navigate(`/app/rencontres/discussions/${match.match_id}`)} autoFocus>
                  <MessageCircle size={16} /> Écrire à {match.first_name}
                </button>
                <button type="button" className="btn btn-ghost" onClick={() => setMatch(null)}>Plus tard</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

function Matches() {
  const toast = useToast();
  const [items, setItems] = useState(null);

  useEffect(() => {
    api.get('/dating/matches')
      .then(({ data }) => setItems(data.data))
      .catch((e) => { toast.error(e.response?.data?.message || 'Impossible de charger les discussions'); setItems([]); });
  }, [toast]);

  if (!items) return <LoadingSkeleton />;

  if (items.length === 0) {
    return (
      <section className="card dating-empty">
        <MessageCircle size={26} />
        <h2>Aucune discussion pour l'instant</h2>
        <p>Quand une personne qui vous intéresse vous choisit aussi, la discussion apparaît ici.</p>
        <Link to="/app/rencontres" className="btn btn-outline btn-sm">Voir les propositions</Link>
      </section>
    );
  }

  return (
    <div className="dating-stack">
      <PushToggle compact />
      <ul className="dating-matches">
        {items.map((m) => (
          <li key={m.id}>
            <Link to={`/app/rencontres/discussions/${m.id}`} className={`card dating-match ${m.open ? '' : 'is-closed'}`}>
              <Avatar name={m.other.first_name} size={44} />
              <div className="dating-match__body">
                <p className="dating-match__name">
                  {m.other.first_name}{m.other.age ? `, ${m.other.age} ans` : ''}
                  {m.percentage !== null && <span className="dating-match__pct">{m.percentage}%</span>}
                </p>
                <p className="dating-match__last">
                  {!m.open ? 'Discussion terminée'
                    : m.last_message ? `${m.last_message.mine ? 'Vous : ' : ''}${m.last_message.body}`
                      : 'Dites bonjour !'}
                </p>
              </div>
              {m.unread > 0 && <span className="dating-match__unread" aria-label={`${m.unread} non lus`}>{m.unread}</span>}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ProfileSection({ status }) {
  const toast = useToast();
  const navigate = useNavigate();
  const [deleting, setDeleting] = useState(false);

  async function remove() {
    if (!window.confirm('Supprimer votre profil de rencontre ? Vos discussions seront fermées.')) return;
    setDeleting(true);
    try {
      await api.delete('/dating/profile');
      toast.success('Profil de rencontre supprimé');
      await refreshDatingStatus();
      navigate('/app/rencontres');
    } catch (e) {
      toast.error(e.response?.data?.message || 'Suppression impossible');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="dating-stack">
      <DatingProfileForm
        key={status.profile.id}
        options={status.options}
        profile={status.profile}
        onSaved={() => refreshDatingStatus()}
      />
      <PushToggle />
      <section className="card dating-safety">
        <h2><ShieldCheck size={18} /> Rester en sécurité</h2>
        <ul>{SAFETY_TIPS.map((t) => <li key={t}>{t}</li>)}</ul>
      </section>
      <section className="card dating-danger">
        <div>
          <h2>Supprimer mon profil de rencontre</h2>
          <p>Vous ne serez plus proposé·e et vos discussions seront fermées. Votre test solo est conservé.</p>
        </div>
        <button type="button" className="btn btn-outline" onClick={remove} disabled={deleting}>
          {deleting ? <Loader2 size={16} className="spin" /> : <Trash2 size={16} />} Supprimer
        </button>
      </section>
    </div>
  );
}

