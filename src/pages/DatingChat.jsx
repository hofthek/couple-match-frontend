import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Ban, Flag, Loader2, MapPin, Send, ShieldCheck, Sparkles, XCircle } from 'lucide-react';
import api from '../api/client';
import Avatar from '../components/Avatar';
import PushToggle from '../components/PushToggle';
import LoadingSkeleton from '../components/LoadingSkeleton';
import { useToast } from '../components/useToast';
import { refreshDatingStatus, useDatingStatus } from '../lib/datingStatus';
import './Dating.css';

const POLL_MS = 5000;

function mergeMessages(list, incoming) {
  const seen = new Set(list.map((m) => m.id));
  const added = incoming.filter((m) => !seen.has(m.id));
  return added.length ? [...list, ...added] : list;
}

export default function DatingChat() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const status = useDatingStatus();
  const [match, setMatch] = useState(null);
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [reporting, setReporting] = useState(false);
  const listRef = useRef(null);
  const lastAtRef = useRef(null);

  const fetchMatch = useCallback(async (initial = false) => {
    const params = !initial && lastAtRef.current ? { after: lastAtRef.current } : {};
    const { data } = await api.get(`/dating/matches/${id}`, { params });
    const m = data.data;
    setMatch(m);
    setMessages((list) => {
      const next = initial ? m.messages : mergeMessages(list, m.messages);
      if (next.length) lastAtRef.current = next[next.length - 1].at;
      return next;
    });
    return m;
  }, [id]);

  useEffect(() => {
    let cancelled = false;
    lastAtRef.current = null;
    fetchMatch(true)
      .then((m) => {
        if (cancelled) return;
        document.title = `${m.other.first_name} — Rencontres`;
        refreshDatingStatus();
      })
      .catch(() => { if (!cancelled) navigate('/app/rencontres/discussions', { replace: true }); });
    return () => { cancelled = true; document.title = 'CoupleMatch'; };
  }, [fetchMatch, navigate]);

  // Nouveaux messages : interrogation régulière, seulement quand la page est visible.
  useEffect(() => {
    if (!match?.open) return undefined;
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') fetchMatch().catch(() => {});
    }, POLL_MS);
    return () => clearInterval(timer);
  }, [match?.open, fetchMatch]);

  useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [messages.length]);

  async function send(e) {
    e?.preventDefault?.();
    const body = draft.trim();
    if (!body || sending) return;
    setSending(true);
    try {
      const { data } = await api.post(`/dating/matches/${id}/messages`, { body });
      setMessages((list) => mergeMessages(list, [data.data]));
      lastAtRef.current = data.data.at;
      setDraft('');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Message non envoyé');
      if (err.response?.data?.errors?.code === 'closed') fetchMatch(true).catch(() => {});
    } finally {
      setSending(false);
    }
  }

  function onKeyDown(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  }

  async function closeMatch() {
    if (!window.confirm(`Mettre fin à la discussion avec ${match.other.first_name} ? Vous ne pourrez plus vous écrire.`)) return;
    try {
      await api.post(`/dating/matches/${id}/close`);
      toast.success('Discussion terminée');
      fetchMatch(true);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Action impossible');
    }
  }

  async function block() {
    if (!window.confirm(`Bloquer ${match.other.first_name} ? Vous ne vous verrez plus et ne pourrez plus vous écrire.`)) return;
    try {
      await api.post(`/dating/profiles/${match.other.profile_id}/block`);
      toast.success(`${match.other.first_name} est bloqué·e`);
      navigate('/app/rencontres/discussions');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Action impossible');
    }
  }

  if (status && !status.available) return <Navigate to="/app" replace />;
  if (!match) return <div className="dating"><LoadingSkeleton /></div>;

  const other = match.other;

  return (
    <div className="dating dating-chat">
      <header className="dating-chat__head">
        <Link to="/app/rencontres/discussions" className="dating-chat__back" aria-label="Retour aux discussions">
          <ArrowLeft size={18} />
        </Link>
        <Avatar name={other.first_name} size={42} />
        <div className="dating-chat__who">
          <h1>{other.first_name}{other.age ? `, ${other.age} ans` : ''}</h1>
          {other.city && <p><MapPin size={12} /> {other.city}</p>}
        </div>
        {match.session_id && (
          <Link to={`/app/result/${match.session_id}`} className="btn btn-outline btn-sm dating-chat__score">
            <Sparkles size={14} /> {match.percentage}%<span className="dating-chat__score-label"> compatibles</span>
          </Link>
        )}
      </header>

      <div className="dating-chat__messages" ref={listRef} aria-live="polite">
        <div className="dating-chat__safety">
          <ShieldCheck size={16} />
          <p>
            Ne donnez jamais d'argent ni de code reçu par SMS. Pour un premier rendez-vous, choisissez un lieu public.
          </p>
        </div>
        {other.bio && <p className="dating-chat__bio">{other.first_name} : « {other.bio} »</p>}
        {messages.length === 0 && match.open && (
          <>
            <p className="dating-chat__empty">C'est réciproque ! Lancez la conversation, par exemple sur un point de votre résultat.</p>
            <PushToggle compact />
          </>
        )}
        {messages.map((m) => (
          <div key={m.id} className={`dating-msg ${m.mine ? 'is-mine' : ''}`}>
            <p>{m.body}</p>
            <time dateTime={m.at}>{new Date(m.at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</time>
          </div>
        ))}
      </div>

      {match.open ? (
        <form className="dating-chat__composer" onSubmit={send}>
          <label htmlFor="dating-draft" className="sr-only">Votre message</label>
          <textarea
            id="dating-draft"
            rows={1}
            value={draft}
            maxLength={status?.options?.message_max || 1000}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder={`Écrire à ${other.first_name}…`}
          />
          <button type="submit" className="btn btn-primary" disabled={sending || !draft.trim()} aria-label="Envoyer">
            {sending ? <Loader2 size={16} className="spin" /> : <Send size={16} />}
          </button>
        </form>
      ) : (
        <p className="dating-chat__closed">
          {match.closed_by_me ? 'Vous avez mis fin à cette discussion.' : 'Cette discussion est terminée.'}
        </p>
      )}

      <div className="dating-chat__tools">
        {match.open && (
          <button type="button" className="btn btn-ghost btn-sm" onClick={closeMatch}><XCircle size={14} /> Mettre fin</button>
        )}
        {other.profile_id && (
          <>
            <button type="button" className="btn btn-ghost btn-sm" onClick={block}><Ban size={14} /> Bloquer</button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setReporting(true)}><Flag size={14} /> Signaler</button>
          </>
        )}
      </div>

      {reporting && (
        <ReportDialog
          name={other.first_name}
          profileId={other.profile_id}
          reasons={status?.options?.report_reasons || {}}
          onClose={() => setReporting(false)}
          onDone={() => navigate('/app/rencontres/discussions')}
        />
      )}
    </div>
  );
}

function ReportDialog({ name, profileId, reasons, onClose, onDone }) {
  const toast = useToast();
  const ref = useRef(null);
  const [reason, setReason] = useState('');
  const [details, setDetails] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  async function submit(e) {
    e.preventDefault();
    setSending(true);
    try {
      const { data } = await api.post(`/dating/profiles/${profileId}/report`, { reason, details });
      toast.success(data.message);
      onDone();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Signalement impossible');
      setSending(false);
    }
  }

  return (
    <dialog ref={ref} className="dating-dialog" onClose={onClose} aria-labelledby="report-title">
      <form onSubmit={submit}>
        <h2 id="report-title">Signaler {name}</h2>
        <p className="dating-dialog__lead">
          {name} sera aussitôt bloqué·e. L'équipe de modération lira cette discussion pour décider de la suite.
        </p>
        <fieldset>
          <legend>Motif</legend>
          {Object.entries(reasons).map(([key, label]) => (
            <label key={key} className="dating-check">
              <input type="radio" name="reason" value={key} checked={reason === key} onChange={() => setReason(key)} required />
              <span>{label}</span>
            </label>
          ))}
        </fieldset>
        <label className="dating-field">
          Précisions <span className="dating-field__optional">(facultatif)</span>
          <textarea rows={3} maxLength={2000} value={details} onChange={(e) => setDetails(e.target.value)} />
        </label>
        <div className="dating-dialog__actions">
          <button type="button" className="btn btn-ghost" onClick={() => ref.current?.close()}>Annuler</button>
          <button type="submit" className="btn btn-primary" disabled={!reason || sending}>
            {sending && <Loader2 size={16} className="spin" />} Signaler et bloquer
          </button>
        </div>
      </form>
    </dialog>
  );
}
