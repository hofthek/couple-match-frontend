import { useState } from 'react';
import { Check, Loader2, Pencil, X } from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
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
    </section>
  );
}
