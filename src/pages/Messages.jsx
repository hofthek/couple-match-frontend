import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Bell } from 'lucide-react';
import ApiErrorBlock from '../components/ApiErrorBlock';
import LoadingSkeleton from '../components/LoadingSkeleton';
import PushToggle from '../components/PushToggle';
import { markAnnouncementsRead, refreshAnnouncements, useAnnouncements } from '../lib/announcements';
import './Messages.css';

const dateFormat = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });

// Messages de l'équipe CoupleMatch. Les messages non lus gardent leur repère « Nouveau » pendant
// la visite ; ils sont marqués lus dès l'ouverture de la page.
export default function Messages() {
  const state = useAnnouncements();
  const [error, setError] = useState('');
  const [fresh, setFresh] = useState(null);
  const marked = useRef(false);

  useEffect(() => {
    document.title = 'Messages — CoupleMatch';
    return () => { document.title = 'CoupleMatch'; };
  }, []);

  useEffect(() => {
    refreshAnnouncements()
      .then((data) => {
        if (!data || marked.current) return;
        marked.current = true;
        setFresh(new Set(data.items.filter((m) => m.unread).map((m) => m.id)));
        markAnnouncementsRead();
      })
      .catch((e) => setError(e.response?.data?.message || 'Impossible de charger les messages.'));
  }, []);

  const head = (
    <header className="messages-head">
      <h1 className="display messages-title">Messages</h1>
      <p>Les nouvelles de l'équipe CoupleMatch.</p>
    </header>
  );

  if (error && !state?.items?.length) {
    return (
      <div className="messages">
        {head}
        <ApiErrorBlock message={error} onRetry={() => { setError(''); refreshAnnouncements().catch((e) => setError(e.response?.data?.message || 'Erreur')); }} backTo="/app" backLabel="Accueil" />
      </div>
    );
  }

  if (!state || fresh === null) {
    return (
      <div className="messages">
        {head}
        <LoadingSkeleton variant="cards" />
      </div>
    );
  }

  return (
    <div className="messages">
      {head}
      <PushToggle compact />

      {state.items.length === 0 ? (
        <div className="messages-empty">
          <span className="messages-empty__icon"><Bell size={28} /></span>
          <h2>Aucun message pour le moment</h2>
          <p>Les annonces de l'équipe CoupleMatch apparaîtront ici.</p>
        </div>
      ) : (
        <ul className="messages-list">
          {state.items.map((m, i) => (
            <motion.li
              key={m.id}
              className={`messages-item ${fresh.has(m.id) ? 'is-new' : ''}`}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: Math.min(i, 8) * 0.04 }}
            >
              <div className="messages-item__top">
                <h2>{m.title}</h2>
                {fresh.has(m.id) && <span className="messages-item__new">Nouveau</span>}
              </div>
              <p className="messages-item__body">{m.body}</p>
              <time dateTime={m.created_at}>{dateFormat.format(new Date(m.created_at))}</time>
            </motion.li>
          ))}
        </ul>
      )}
    </div>
  );
}
