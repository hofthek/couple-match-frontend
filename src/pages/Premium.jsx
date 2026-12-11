import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { CheckCircle2, Heart, LineChart, Loader2, MessagesSquare, Star, Trophy, XCircle } from 'lucide-react';
import api from '../api/client';
import LoadingSkeleton from '../components/LoadingSkeleton';
import { formatPrice, refreshPremium, setPremium, usePremium } from '../lib/premium';
import './Premium.css';

const dateFormat = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });

function Benefits({ premium }) {
  return (
    <ul className="premium-benefits">
      <li>
        <MessagesSquare size={18} />
        <div>
          <strong>Coach illimité</strong>
          <span>Sans Premium : {premium.free_coach_messages} question{premium.free_coach_messages > 1 ? 's' : ''} par mois.</span>
        </div>
      </li>
      <li>
        <Trophy size={18} />
        <div>
          <strong>Deux défis bonus chaque semaine</strong>
          <span>En plus du défi de la semaine, gratuit pour tous.</span>
        </div>
      </li>
      <li>
        <LineChart size={18} />
        <div>
          <strong>Courbe complète de votre compatibilité</strong>
          <span>Sans Premium : les {premium.free_history_points} derniers tests.</span>
        </div>
      </li>
      <li>
        <Heart size={18} />
        <div>
          <strong>Pour vous deux</strong>
          <span>Votre partenaire de duo en profite aussi, sans payer.</span>
        </div>
      </li>
    </ul>
  );
}

// Premium : coach illimité, défis bonus et courbe complète, payé en mobile money par PayMaster.
// Au retour du guichet (?paiement=<id>), l'état du paiement est relu auprès de l'API.
export default function Premium() {
  const premium = usePremium();
  const [searchParams, setSearchParams] = useSearchParams();
  const paymentId = searchParams.get('paiement');
  const [payment, setPayment] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const tries = useRef(0);

  useEffect(() => {
    document.title = 'Premium — CoupleMatch';
    refreshPremium();
    return () => { document.title = 'CoupleMatch'; };
  }, []);

  // Retour du guichet : le paiement peut rester « en attente » quelques secondes (validation sur le téléphone).
  useEffect(() => {
    if (!paymentId) return undefined;
    let timer;
    let alive = true;
    tries.current = 0;
    const check = () => {
      api.get(`/premium/payments/${paymentId}`)
        .then((r) => {
          if (!alive) return;
          const data = r.data?.data;
          setPayment(data);
          if (data?.premium) setPremium(data.premium);
          if (data?.status === 'pending' && tries.current < 20) {
            tries.current += 1;
            timer = setTimeout(check, 3000);
          }
        })
        .catch(() => { if (alive) setPayment({ status: 'unknown' }); });
    };
    check();
    return () => { alive = false; clearTimeout(timer); };
  }, [paymentId]);

  async function buy() {
    setBusy(true);
    setError('');
    try {
      const r = await api.post('/premium/checkout');
      window.location.assign(r.data.data.checkout_url);
    } catch (e) {
      setError(e.response?.data?.message || 'Le paiement n\'a pas pu démarrer.');
      setBusy(false);
    }
  }

  const head = (
    <header className="premium-head">
      <span className="premium-head__icon"><Star size={22} /></span>
      <h1 className="display premium-title">CoupleMatch Premium</h1>
    </header>
  );

  if (!premium) {
    return <div className="premium">{head}<LoadingSkeleton variant="cards" /></div>;
  }

  if (!premium.enabled) {
    return (
      <div className="premium">
        {head}
        <div className="card premium-card">
          <p className="premium-lead">Bonne nouvelle : pour le moment, tout CoupleMatch est gratuit, coach et défis bonus compris.</p>
          <Link to="/app" className="btn btn-primary">Retour à l'accueil</Link>
        </div>
      </div>
    );
  }

  const until = premium.until ? dateFormat.format(new Date(premium.until)) : null;

  return (
    <div className="premium">
      {head}

      {paymentId && payment && (
        <motion.div
          className={`premium-payment ${payment.status === 'paid' ? 'is-paid' : payment.status === 'failed' ? 'is-failed' : ''}`}
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          role="status"
        >
          {payment.status === 'paid' && <><CheckCircle2 size={20} /> <span>Paiement reçu, merci ! Premium est actif.</span></>}
          {payment.status === 'failed' && <><XCircle size={20} /> <span>Le paiement n'a pas abouti. Aucun montant n'a été prélevé ; vous pouvez réessayer.</span></>}
          {payment.status === 'pending' && <><Loader2 size={20} className="spin" /> <span>Paiement en cours de validation… Validez-le sur votre téléphone si on vous le demande.</span></>}
          {payment.status === 'unknown' && <span>Impossible de lire l'état du paiement. Revenez dans un instant.</span>}
          <button type="button" className="premium-payment__close" onClick={() => setSearchParams({})} aria-label="Fermer">×</button>
        </motion.div>
      )}

      <div className="card premium-card">
        {premium.premium ? (
          <>
            <p className="premium-status">
              <CheckCircle2 size={18} />
              {premium.via_partner
                ? `Premium offert par ${premium.via_partner} jusqu'au ${until}.`
                : `Premium actif jusqu'au ${until}.`}
            </p>
            <Benefits premium={premium} />
            {premium.available && !premium.via_partner && (
              <button type="button" className="btn btn-ghost" onClick={buy} disabled={busy}>
                {busy ? <Loader2 size={16} className="spin" /> : null} Prolonger de {premium.period_days} jours ({formatPrice(premium.price, premium.currency)})
              </button>
            )}
          </>
        ) : (
          <>
            <p className="premium-price">
              <strong>{formatPrice(premium.price, premium.currency)}</strong>
              <span>pour {premium.period_days} jours, sans renouvellement automatique</span>
            </p>
            <Benefits premium={premium} />
            {error && <p className="premium-error" role="alert">{error}</p>}
            {premium.available ? (
              <button type="button" className="btn btn-primary premium-buy" onClick={buy} disabled={busy}>
                {busy ? <><Loader2 size={16} className="spin" /> Ouverture du paiement…</> : `Passer à Premium — ${formatPrice(premium.price, premium.currency)}`}
              </button>
            ) : (
              <p className="premium-soon">Le paiement en ligne arrive très bientôt.</p>
            )}
            <p className="premium-fine">Paiement mobile money sécurisé par PayMaster. Vous choisissez votre opérateur sur la page de paiement.</p>
          </>
        )}
      </div>
    </div>
  );
}
