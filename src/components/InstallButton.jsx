import { useRef, useSyncExternalStore } from 'react';
import { Download, Share, SquarePlus, X } from 'lucide-react';
import { getInstallMode, promptInstall, subscribe } from '../pwa/install';
import './InstallButton.css';

// Bouton « Installer » : invite native sur Chrome / Edge / Android,
// fiche d'explication sur Safari iOS, rien du tout si l'application est déjà installée.
export default function InstallButton() {
  const mode = useSyncExternalStore(subscribe, getInstallMode, () => null);
  const dialogRef = useRef(null);

  if (!mode) return null;

  function handleClick() {
    if (mode === 'prompt') promptInstall();
    else dialogRef.current?.showModal();
  }

  return (
    <>
      <button
        type="button"
        className="btn btn-outline btn-sm install-btn"
        onClick={handleClick}
        title="Installer l'application"
      >
        <Download size={15} />
        <span className="install-btn__label">Installer</span>
      </button>

      {mode === 'ios' && (
        <dialog
          ref={dialogRef}
          className="install-sheet"
          aria-labelledby="install-sheet-title"
          onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}
        >
          <div className="install-sheet__body">
            <button
              type="button"
              className="install-sheet__close"
              onClick={() => dialogRef.current?.close()}
              aria-label="Fermer"
            >
              <X size={18} />
            </button>
            <img src="/apple-touch-icon-180x180.png" alt="" className="install-sheet__icon" />
            <h2 id="install-sheet-title" className="install-sheet__title">Installer CoupleMatch</h2>
            <p className="install-sheet__lead">
              Ajoutez l'application à votre écran d'accueil pour l'ouvrir en plein écran, comme une vraie app.
            </p>
            <ol className="install-sheet__steps">
              <li>
                <span className="install-sheet__step-icon"><Share size={18} /></span>
                <span>Touchez <strong>Partager</strong> dans la barre de Safari.</span>
              </li>
              <li>
                <span className="install-sheet__step-icon"><SquarePlus size={18} /></span>
                <span>Choisissez <strong>Sur l'écran d'accueil</strong>, puis <strong>Ajouter</strong>.</span>
              </li>
            </ol>
            <button type="button" className="btn btn-primary install-sheet__ok" onClick={() => dialogRef.current?.close()}>
              C'est compris
            </button>
          </div>
        </dialog>
      )}
    </>
  );
}
