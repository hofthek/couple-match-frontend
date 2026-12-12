import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { QRCodeSVG } from 'qrcode.react';
import {
  ArrowRight, Copy, Share2, RefreshCw, Link2Off, Sparkles, ShieldCheck, Users, Pencil, Loader2, UserRound,
} from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import ApiErrorBlock from '../components/ApiErrorBlock';
import LoadingSkeleton from '../components/LoadingSkeleton';
import Avatar from '../components/Avatar';
import { useToast } from '../components/useToast';
import { resultTone } from '../lib/relationship';
import DatingTeaser from '../components/DatingTeaser';
import PortraitCard from '../components/PortraitCard';
import AccountCard from '../components/AccountCard';
import DeleteAccount from '../components/DeleteAccount';
import './Profile.css';

export default function Profile() {
  const { user } = useAuth();
  const toast = useToast();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    document.title = 'Mon profil — CoupleMatch';
    return () => { document.title = 'CoupleMatch'; };
  }, []);

  const load = useCallback(async () => {
    setError('');
    try {
      const { data } = await api.get('/profile');
      setProfile(data.data);
    } catch (e) {
      setError(e.response?.data?.message || 'Impossible de charger votre profil.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const link = profile?.link;
  const linkUrl = link ? `${window.location.origin}/c/${link.token}` : '';
  const firstName = (user?.name || '').trim().split(' ')[0];

  async function createLink() {
    if (link && !window.confirm('Créer un nouveau lien ? L\'ancien ne fonctionnera plus.')) return;
    setBusy(true);
    try {
      await api.post('/profile/link');
      toast.success(link ? 'Nouveau lien créé' : 'Votre lien est prêt');
      await load();
    } catch (e) {
      toast.error(e.response?.data?.message || 'Impossible de créer le lien');
    } finally {
      setBusy(false);
    }
  }

  async function revokeLink() {
    if (!window.confirm('Désactiver votre lien ? Plus personne ne pourra l\'utiliser.')) return;
    setBusy(true);
    try {
      await api.delete('/profile/link');
      toast.success('Lien désactivé');
      await load();
    } catch {
      toast.error('Impossible de désactiver le lien');
    } finally {
      setBusy(false);
    }
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(linkUrl);
      toast.success('Lien copié');
    } catch {
      toast.error('Impossible de copier');
    }
  }

  async function shareLink() {
    const text = `${firstName ? `${firstName} t'invite` : 'Je t\'invite'} à découvrir si nous sommes compatibles sur CoupleMatch.`;
    if (navigator.share) {
      try { await navigator.share({ title: 'Sommes-nous compatibles ?', text, url: linkUrl }); } catch { /* annulé */ }
    } else {
      copyLink();
    }
  }

  if (loading) {
    return <div className="profile"><LoadingSkeleton variant="cards" /></div>;
  }
  if (error) {
    return (
      <div className="profile">
        <h1 className="display profile-title">Mon profil</h1>
        <ApiErrorBlock message={error} onRetry={load} backTo="/app" backLabel="Tableau de bord" />
      </div>
    );
  }

  const { progress, summary, matches } = profile;
  const started = progress.answered > 0;
  const pct = progress.expected ? Math.round((progress.answered / progress.expected) * 100) : 0;
  const minutes = Math.max(3, Math.round(((progress.expected - progress.answered) * 12) / 60));

  return (
    <div className="profile">
      <motion.header
        className="profile-head"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <span className="badge"><UserRound size={12} /> Profil solo</span>
        <h1 className="display profile-title">Sommes-nous <em>compatibles</em> ?</h1>
        <p className="profile-lead">
          Passez le test de votre côté, puis envoyez votre lien à la personne de votre choix.
          Dès qu'elle a répondu, vous découvrez tous les deux votre compatibilité.
        </p>
      </motion.header>

      <div className="profile-stack">
        {progress.complete && <PortraitCard />}

        {!progress.complete ? (
          <section className="card profile-start">
            <div>
              <h2>{started ? 'Terminez votre profil' : 'Passez le test seul·e'}</h2>
              <p>
                {progress.expected} questions sur vos valeurs, vos projets et votre façon d'aimer.
                Comptez environ {minutes} minutes.
              </p>
              {started && (
                <div className="profile-progress" aria-label={`${progress.answered} réponses sur ${progress.expected}`}>
                  <span style={{ width: `${pct}%` }} />
                </div>
              )}
            </div>
            <Link to="/app/profile/test" className="btn btn-primary">
              {started ? 'Reprendre' : 'Commencer'} <ArrowRight size={16} />
            </Link>
          </section>
        ) : (
          <section className="card profile-link">
            <header>
              <h2>Votre lien personnel</h2>
              <p>
                Envoyez-le à quelqu'un que vous fréquentez, ou que vous aimeriez mieux connaître.
                Si la personne n'a pas encore de profil, elle passera le test avant de voir le résultat.
              </p>
            </header>

            {link ? (
              <div className="profile-link__body">
                <div className="profile-link__qr">
                  <QRCodeSVG value={linkUrl} size={132} bgColor="transparent" fgColor="#f7f1ea" level="M" />
                </div>
                <div className="profile-link__meta">
                  <div className="profile-link__url">
                    <span title={linkUrl}>{linkUrl}</span>
                    <button type="button" className="btn btn-ghost btn-sm icon-btn" onClick={copyLink} aria-label="Copier le lien">
                      <Copy size={14} />
                    </button>
                  </div>
                  <div className="profile-link__actions">
                    <button type="button" className="btn btn-primary btn-sm" onClick={shareLink}>
                      <Share2 size={14} /> Partager
                    </button>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={createLink} disabled={busy}>
                      <RefreshCw size={14} /> Nouveau lien
                    </button>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={revokeLink} disabled={busy}>
                      <Link2Off size={14} /> Désactiver
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <button type="button" className="btn btn-primary" onClick={createLink} disabled={busy}>
                {busy ? <><Loader2 size={16} className="spin" /> Création…</> : <>Créer mon lien <ArrowRight size={16} /></>}
              </button>
            )}

            <p className="profile-privacy">
              <ShieldCheck size={14} />
              <span>
                Avant de comparer, la personne ne voit que votre prénom. Ensuite, chacun voit le score,
                les points d'accord et ses propres réponses, jamais le détail des réponses de l'autre.
              </span>
            </p>
          </section>
        )}

        {progress.complete && <DatingTeaser />}

        <section className="card profile-matches">
          <header>
            <h2><Users size={18} /> Vos comparaisons</h2>
          </header>
          {matches.length === 0 ? (
            <p className="profile-empty">
              {progress.complete
                ? 'Aucune comparaison pour l\'instant. Partagez votre lien pour en obtenir une.'
                : 'Vos comparaisons apparaîtront ici une fois votre profil terminé et votre lien partagé.'}
            </p>
          ) : (
            <ul className="match-list">
              {matches.map((m) => (
                <li key={m.session_id}>
                  <Link to={`/app/result/${m.session_id}`} className="match-item">
                    <Avatar name={m.partner_name} variant="b" size={36} />
                    <span className="match-item__body">
                      <strong>{m.partner_name}</strong>
                      <span>{resultTone('exploring').levels[m.level] || m.level}</span>
                    </span>
                    <span className="match-item__pct">{Math.round(m.percentage)}%</span>
                    <ArrowRight size={16} className="match-item__arrow" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        {summary.length > 0 && (
          <section className="card profile-answers">
            <header className="profile-answers__head">
              <h2><Sparkles size={18} /> Vos réponses</h2>
              <Link to="/app/profile/test" className="btn btn-ghost btn-sm"><Pencil size={14} /> Modifier</Link>
            </header>
            {summary.map((group) => (
              <details key={group.theme?.id ?? 'autres'} className="profile-theme">
                <summary>
                  {group.theme?.name ?? 'Autres questions'}
                  <span>{group.items.length} réponses</span>
                </summary>
                <ul>
                  {group.items.map((item) => (
                    <li key={item.question_id}>
                      <span className="profile-theme__q">{item.title}</span>
                      <span className="profile-theme__a">{item.answer?.text ?? '—'}</span>
                    </li>
                  ))}
                </ul>
              </details>
            ))}
          </section>
        )}

        <AccountCard />
        <DeleteAccount />
      </div>
    </div>
  );
}
