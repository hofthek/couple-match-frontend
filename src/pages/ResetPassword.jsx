import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Heart, ArrowLeft, Loader2 } from 'lucide-react';
import api from '../api/client';
import PasswordInput from '../components/PasswordInput';
import { useToast } from '../components/useToast';
import './Auth.css';

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const email = searchParams.get('email') || '';
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const toast = useToast();
  const linkIsComplete = token && email;

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (password !== confirmation) {
      setError('Les deux mots de passe ne sont pas identiques.');
      return;
    }
    setLoading(true);
    try {
      const { data } = await api.post('/auth/reset-password', {
        token,
        email,
        password,
        password_confirmation: confirmation,
      });
      toast.success(data.message || 'Mot de passe changé.');
      navigate('/login', { replace: true });
    } catch (err) {
      setError(
        err.response?.data?.errors?.password?.[0]
          || err.response?.data?.message
          || 'Le mot de passe n\'a pas pu être changé.'
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-page">
      <Link to="/" className="auth-brand">
        <span className="auth-brand__mark"><Heart size={14} fill="currentColor" /></span>
        CoupleMatch
      </Link>
      <motion.div
        className="auth-card"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <h1>Nouveau mot de passe</h1>
        {linkIsComplete ? (
          <>
            <p className="auth-sub">Pour le compte {email}.</p>
            <form onSubmit={handleSubmit}>
              {error && (
                <div className="auth-error">
                  {error}{' '}
                  {error.includes('plus valable') && <Link to="/forgot-password">Demander un nouveau lien</Link>}
                </div>
              )}
              <label>
                Nouveau mot de passe
                <PasswordInput
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  placeholder="8 caractères minimum"
                />
              </label>
              <label>
                Confirmer le mot de passe
                <PasswordInput
                  value={confirmation}
                  onChange={(e) => setConfirmation(e.target.value)}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  placeholder="••••••••"
                />
              </label>
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? <><Loader2 size={16} className="spin" /> Enregistrement…</> : 'Changer le mot de passe'}
              </button>
            </form>
          </>
        ) : (
          <div className="auth-error">
            Ce lien est incomplet. Ouvrez celui de l'e-mail en entier, ou <Link to="/forgot-password">demandez un nouveau lien</Link>.
          </div>
        )}
      </motion.div>
      <p className="back-home">
        <Link to="/login"><ArrowLeft size={14} /> Retour à la connexion</Link>
      </p>
    </div>
  );
}
