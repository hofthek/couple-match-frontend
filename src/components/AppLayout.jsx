import { NavLink, Link, Outlet, useNavigate } from 'react-router-dom';
import { Bell, Heart, HeartHandshake, LayoutDashboard, ListChecks, History, LogOut, Sun, MessagesSquare, UserRound } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import Avatar from './Avatar';
import InstallButton from './InstallButton';
import { useDatingStatus } from '../lib/datingStatus';
import { useAnnouncements } from '../lib/announcements';
import { disablePush } from '../pwa/push';
import './AppLayout.css';

const NAV = [
  { to: '/app', label: 'Accueil', icon: LayoutDashboard, end: true },
  { to: '/app/daily', label: 'Du jour', icon: Sun },
  { to: '/app/questionnaire', label: 'Test', icon: ListChecks },
  { to: '/app/coach', label: 'Coach', icon: MessagesSquare },
  { to: '/app/history', label: 'Historique', icon: History },
  { to: '/app/profile', label: 'Profil', icon: UserRound },
  // Rencontres : seulement quand la fonctionnalité est ouverte à ce compte.
  { to: '/app/rencontres', label: 'Rencontres', icon: HeartHandshake, dating: true },
];

export default function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const dating = useDatingStatus();
  const announcements = useAnnouncements();
  const unreadNews = announcements?.unread ?? 0;
  const nav = NAV.filter((item) => !item.dating || dating?.available);

  async function handleLogout() {
    // Désabonnement côté serveur tant que la session est encore valide.
    await disablePush().catch(() => {});
    logout();
    navigate('/', { replace: true });
  }

  return (
    <div className="app-layout">
      <header className="app-header">
        <div className="app-header__inner">
          <Link to="/app" className="app-logo">
            <span className="app-logo__mark"><Heart size={14} fill="currentColor" /></span>
            <span className="app-logo__text">CoupleMatch</span>
          </Link>

          <nav className="app-nav" aria-label="Navigation principale">
            {nav.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) => `app-nav__link ${isActive ? 'is-active' : ''}`}
                  title={item.label}
                >
                  <Icon size={15} aria-hidden="true" />
                  <span className="app-nav__label">{item.label}</span>
                  {item.dating && dating?.unread > 0 && (
                    <span className="app-nav__badge" aria-label={`${dating.unread} messages non lus`}>{dating.unread}</span>
                  )}
                </NavLink>
              );
            })}
          </nav>

          <div className="app-user">
            <InstallButton />
            <NavLink
              to="/app/messages"
              className={({ isActive }) => `app-user__news ${isActive ? 'is-active' : ''}`}
              title="Messages de CoupleMatch"
              aria-label={unreadNews > 0 ? `Messages de CoupleMatch, ${unreadNews} non lu${unreadNews > 1 ? 's' : ''}` : 'Messages de CoupleMatch'}
            >
              <Bell size={17} aria-hidden="true" />
              {unreadNews > 0 && <span className="app-nav__badge" aria-hidden="true">{unreadNews > 9 ? '9+' : unreadNews}</span>}
            </NavLink>
            <Avatar name={user?.name} size={32} />
            <span className="app-user__name">{user?.name}</span>
            <button
              type="button"
              onClick={handleLogout}
              className="btn btn-ghost btn-sm app-user__logout"
              title="Se déconnecter"
              aria-label="Se déconnecter"
            >
              <LogOut size={15} />
            </button>
          </div>
        </div>
      </header>

      <main className="app-main">
        <Outlet />
      </main>

      <nav className="app-bottom-nav" aria-label="Navigation mobile">
        {nav.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => `app-bottom-nav__link ${isActive ? 'is-active' : ''}`}
            >
              <span className="app-bottom-nav__icon">
                <Icon size={20} aria-hidden="true" />
                {item.dating && dating?.unread > 0 && (
                  <span className="app-nav__badge" aria-label={`${dating.unread} messages non lus`}>{dating.unread}</span>
                )}
              </span>
              <span className="app-bottom-nav__label">{item.label}</span>
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
}
