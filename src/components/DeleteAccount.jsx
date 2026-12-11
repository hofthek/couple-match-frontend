import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Loader2, Trash2 } from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import PasswordInput from './PasswordInput';
import { useToast } from './useToast';
import './DeleteAccount.css';

// Suppression du compte, avec confirmation par mot de passe. Les données personnelles sont effacées ;
// l'historique partagé avec le partenaire reste chez lui, affiché « Compte supprimé ».
export default function DeleteAccount() {
  const [open, setOpen] = useState(false);

  return (
    <section className="card delete-account">
      <div>
        <h2>Supprimer mon compte</h2>
        <p>Vos données personnelles sont effacées et votre duo prend fin. Cette action est définitive.</p>
      </div>
      <button type="button" className="btn btn-outline delete-account__open" onClick={() => setOpen(true)}>
        <Trash2 size={16} /> Supprimer
      </button>
      {open && <DeleteAccountDialog onClose={() => setOpen(false)} />}
    </section>
  );
}

function DeleteAccountDialog({ onClose }) {
  const ref = useRef(null);
  const { logout } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api.delete('/account', { data: { password } });
      logout();
      toast.success('Votre compte a été supprimé');
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || 'La suppression a échoué. Réessayez.');
      setBusy(false);
    }
  }

  return (
    <dialog ref={ref} className="delete-account__dialog" onClose={onClose} aria-labelledby="delete-account-title">
      <form onSubmit={submit}>
        <h2 id="delete-account-title">Supprimer votre compte ?</h2>
        <ul className="delete-account__list">
          <li>Effacés : votre nom, votre e-mail, votre profil solo et vos liens, votre profil et vos messages des Rencontres.</li>
          <li>Votre duo prend fin et votre partenaire est prévenu·e. Vos résultats communs restent dans son historique, sous le nom « Compte supprimé ».</li>
          <li>Vous pourrez recréer un compte plus tard avec la même adresse, mais rien ne sera récupéré.</li>
        </ul>
        <label className="delete-account__field">
          Votre mot de passe, pour confirmer
          <PasswordInput
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoComplete="current-password"
            autoFocus
          />
        </label>
        {error && <p className="delete-account__error" role="alert">{error}</p>}
        <div className="delete-account__actions">
          <button type="button" className="btn btn-ghost" onClick={onClose} disabled={busy}>Annuler</button>
          <button type="submit" className="btn btn-danger" disabled={busy || !password}>
            {busy ? <Loader2 size={16} className="spin" /> : <Trash2 size={16} />} Supprimer définitivement
          </button>
        </div>
      </form>
    </dialog>
  );
}
