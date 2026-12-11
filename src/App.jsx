import { useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Landing from './pages/Landing';
import Login from './pages/Login';
import Register from './pages/Register';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import Join from './pages/Join';
import AppLayout from './components/AppLayout';
import Dashboard from './pages/Dashboard';
import Questionnaire from './pages/Questionnaire';
import Result from './pages/Result';
import ResultDetails from './pages/ResultDetails';
import History from './pages/History';
import Daily from './pages/Daily';
import Coach from './pages/Coach';
import Profile from './pages/Profile';
import CompatibilityInvite from './pages/CompatibilityInvite';
import Dating from './pages/Dating';
import DatingChat from './pages/DatingChat';
import Messages from './pages/Messages';
import Challenges from './pages/Challenges';
import Premium from './pages/Premium';
import { hideSplash } from './splash';
import './App.css';

function ProtectedRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();
  if (loading) return <div className="app-loading">Chargement…</div>;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return children;
}

export default function App() {
  const { loading } = useAuth();

  // L'écran de démarrage reste affiché jusqu'à ce que la session soit connue.
  useEffect(() => {
    if (!loading) hideSplash();
  }, [loading]);

  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/join" element={<Join />} />
      <Route path="/c/:token" element={<CompatibilityInvite />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route
        path="/app"
        element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="questionnaire" element={<Questionnaire key="couple" />} />
        <Route path="result/:id" element={<Result />} />
        <Route path="result/:id/details" element={<ResultDetails />} />
        <Route path="history" element={<History />} />
        <Route path="daily" element={<Daily />} />
        <Route path="coach" element={<Coach />} />
        <Route path="coach/:conversationId" element={<Coach />} />
        <Route path="profile" element={<Profile />} />
        <Route path="profile/test" element={<Questionnaire mode="solo" key="solo" />} />
        <Route path="rencontres" element={<Dating section="suggestions" />} />
        <Route path="rencontres/discussions" element={<Dating section="matches" />} />
        <Route path="rencontres/discussions/:id" element={<DatingChat />} />
        <Route path="rencontres/profil" element={<Dating section="profile" />} />
        <Route path="messages" element={<Messages />} />
        <Route path="defis" element={<Challenges />} />
        <Route path="premium" element={<Premium />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
