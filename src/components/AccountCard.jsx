import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Download, Loader2, Pencil, Star, X } from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { formatPrice, usePremium } from '../lib/premium';
import Avatar from './Avatar';
import { useToast } from './useToast';
import './AccountCard.css';

// Mon compte : nom affiché (modifiable) et adresse e-mail. Le partenaire du duo est prévenu d'un
// changement de nom.
export default function AccountCard() {
  const { user, updateUser } = useAuth();
  const toast = useToast();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(user?.name ?? '');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [exporting, setExporting] = useState(false);
  const premium = usePremium();

  // « Télécharger mes données » : fichier JSON envoyé par l'API (avec le jeton, donc pas un simple lien).
  async function downloadData() {
    setExporting(true);
    try {
      const response = await api.get('/account/export', { responseType: 'blob' });
      const disposition = response.headers['content-disposition'] || '';
      const filename = disposition.match(/filename="([^"]+)"/)?.[1] || `couplematch-mes-donnees-${new Date().toISOString().slice(0, 10)}.json`;
      const url = URL.createObjectURL(response.data);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      toast.success('Vos données sont téléchargées');
    } catch (err) {
      toast.error(err.response?.status === 429 ? 'Trop de téléchargements. Réessayez dans une minute.' : 'Le téléchargement a échoué.');
    } finally {
      setExporting(false);
    }
  }

  function startEditing() {
    setName(user?.name ?? '');
    setError('');
    setEditing(true);
  }

  async function save(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const { data } = await api.patch('/me', { name });
      updateUser({ name: data.data.name });
      toast.success('Nom mis à jour');
      setEditing(false);
    } catch (err) {
      setError(err.response?.data?.errors?.name?.[0] || err.response?.data?.message || 'Impossible de changer le nom.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="card account-card">
      <h2>Mon compte</h2>
      <div className="account-card__row">
        <Avatar name={user?.name} size={44} />
        {editing ? (
          <form className="account-card__form" onSubmit={save}>
            <label className="account-card__label" htmlFor="account-name">Votre nom</label>
            <div className="account-card__field">
              <input
                id="account-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                minLength={2}
                maxLength={255}
                autoComplete="name"
                autoFocus
              />
              <button type="submit" className="btn btn-primary btn-sm" disabled={busy || name.trim().length < 2}>
                {busy ? <Loader2 size={14} className="spin" /> : <Check size={14} />} Enregistrer
              </button>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEditing(false)} disabled={busy}>
                <X size={14} /> Annuler
              </button>
            </div>
            {error && <p className="account-card__error" role="alert">{error}</p>}
            <p className="account-card__hint">Votre partenaire de duo sera prévenu·e du changement.</p>
          </form>
        ) : (
          <>
            <div className="account-card__info">
              <strong>{user?.name}</strong>
              <span>{user?.email}</span>
            </div>
            <button type="button" className="btn btn-ghost btn-sm" onClick={startEditing}>
              <Pencil size={14} /> Modifier
            </button>
          </>
        )}
      </div>
      {premium?.enabled && (
        <div className="account-card__export">
          <div>
            <strong><Star size={13} className="account-card__star" /> Premium</strong>
            <p>
              {premium.premium
                ? `Actif jusqu'au ${new Date(premium.until).toLocaleDateString('fr-FR', { dateStyle: 'long' })}${premium.via_partner ? `, grâce à ${premium.via_partner}` : ''}.`
                : `Coach illimité, défis bonus et courbe complète : ${formatPrice(premium.price, premium.currency)} pour ${premium.period_days} jours.`}
            </p>
          </div>
          <Link to="/app/premium" className="btn btn-ghost btn-sm">{premium.premium ? 'Gérer' : 'Découvrir'}</Link>
        </div>
      )}
      <div className="account-card__export">
        <div>
          <strong>Mes données</strong>
          <p>Un fichier avec votre compte, vos duos, vos réponses, la question du jour, le coach et les Rencontres.</p>
        </div>
        <button type="button" className="btn btn-ghost btn-sm" onClick={downloadData} disabled={exporting}>
          {exporting ? <Loader2 size={14} className="spin" /> : <Download size={14} />} Télécharger mes données
        </button>
      </div>
    </section>
  );
}
