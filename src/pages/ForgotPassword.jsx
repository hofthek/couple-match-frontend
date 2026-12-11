import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Heart, ArrowLeft, Loader2, MailCheck } from 'lucide-react';
import api from '../api/client';
import './Auth.css';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [sent, setSent] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { data } = await api.post('/auth/forgot-password', { email });
      setSent(data.message || 'Si un compte existe avec cet e-mail, un lien vient d\'être envoyé.');
    } catch (err) {
      setError(
        err.response?.status === 429
          ? 'Trop de demandes. Réessayez dans une minute.'
          : err.response?.data?.errors?.email?.[0] || err.response?.data?.message || 'La demande n\'a pas pu être envoyée.'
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
        <h1>Mot de passe oublié</h1>
        {sent ? (
          <div className="auth-success" role="status">
            <MailCheck size={22} />
            <p>{sent}</p>
            <p className="auth-hint">Pensez à regarder dans les courriers indésirables. Le lien est valable une heure.</p>
          </div>
        ) : (
          <>
            <p className="auth-sub">Indiquez l'e-mail de votre compte : nous vous envoyons un lien pour choisir un nouveau mot de passe.</p>
            <form onSubmit={handleSubmit}>
              {error && <div className="auth-error">{error}</div>}
              <label>
                Email
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoComplete="email"
                  placeholder="vous@exemple.com"
                />
              </label>
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? <><Loader2 size={16} className="spin" /> Envoi…</> : 'Recevoir le lien'}
              </button>
            </form>
          </>
        )}
        <p className="auth-footer">
          <Link to="/login">Retour à la connexion</Link>
        </p>
      </motion.div>
      <p className="back-home">
        <Link to="/"><ArrowLeft size={14} /> Retour à l'accueil</Link>
      </p>
    </div>
  );
}
