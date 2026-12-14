import { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, History, LogOut, UserRound } from 'lucide-react';
import Avatar from './Avatar';
import './AccountMenu.css';

// Menu du compte sous l'avatar : profil, historique, déconnexion.
// Clavier : flèches haut / bas, Début / Fin, Échap pour fermer, Tab pour sortir.
export default function AccountMenu({ user, onLogout }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const buttonRef = useRef(null);
  const menuRef = useRef(null);
  const focusFirst = useRef(false);
  const menuId = useId();
  useEffect(() => {
    if (!open) return undefined;
    if (focusFirst.current) {
      focusFirst.current = false;
      menuRef.current?.querySelector('[role="menuitem"]')?.focus();
    }
    function onPointerDown(e) {
      if (!rootRef.current?.contains(e.target)) setOpen(false);
    }
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [open]);

  function items() {
    return [...(menuRef.current?.querySelectorAll('[role="menuitem"]') ?? [])];
  }

  function onButtonKeyDown(e) {
    if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      focusFirst.current = true;
      setOpen(true);
    }
  }

  function onMenuKeyDown(e) {
    const list = items();
    const index = list.indexOf(document.activeElement);
    if (e.key === 'Escape') {
      e.preventDefault();
      setOpen(false);
      buttonRef.current?.focus();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      list[(index + 1) % list.length]?.focus();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      list[(index - 1 + list.length) % list.length]?.focus();
    } else if (e.key === 'Home') {
      e.preventDefault();
      list[0]?.focus();
    } else if (e.key === 'End') {
      e.preventDefault();
      list[list.length - 1]?.focus();
    } else if (e.key === 'Tab') {
      setOpen(false);
    }
  }

  return (
    <div className="account-menu" ref={rootRef}>
      <button
        ref={buttonRef}
        type="button"
        className={`account-menu__button ${open ? 'is-open' : ''}`}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label="Mon compte"
        title="Mon compte"
        onClick={() => setOpen((v) => !v)}
        onKeyDown={onButtonKeyDown}
      >
        <span aria-hidden="true"><Avatar name={user?.name} size={30} /></span>
        <ChevronDown size={14} aria-hidden="true" className="account-menu__chevron" />
      </button>

      {open && (
        <div
          id={menuId}
          ref={menuRef}
          className="account-menu__panel"
          role="menu"
          aria-label="Mon compte"
          onKeyDown={onMenuKeyDown}
        >
          <div className="account-menu__who" role="presentation">
            <span className="account-menu__name">{user?.name}</span>
            {user?.email && <span className="account-menu__email">{user.email}</span>}
          </div>
          <Link to="/app/profile" role="menuitem" className="account-menu__item" onClick={() => setOpen(false)}>
            <UserRound size={16} aria-hidden="true" /> Mon profil
          </Link>
          <Link to="/app/history" role="menuitem" className="account-menu__item" onClick={() => setOpen(false)}>
            <History size={16} aria-hidden="true" /> Historique
          </Link>
          <div className="account-menu__sep" role="separator" />
          <button
            type="button"
            role="menuitem"
            className="account-menu__item account-menu__item--danger"
            onClick={() => { setOpen(false); onLogout(); }}
          >
            <LogOut size={16} aria-hidden="true" /> Se déconnecter
          </button>
        </div>
      )}
    </div>
  );
}
