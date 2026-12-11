import { Check } from 'lucide-react';
import { RELATIONSHIP_OPTIONS } from '../lib/relationship';
import './RelationshipPicker.css';

// Choix du statut de la relation : de vrais boutons radio (flèches du clavier, lecteur d'écran),
// présentés en cartes.
export default function RelationshipPicker({ value, onChange, name = 'relationship_status', disabled = false }) {
  return (
    <fieldset className="rel-picker" disabled={disabled}>
      <legend className="rel-picker__legend">Où en êtes-vous ?</legend>
      <div className="rel-picker__grid">
        {RELATIONSHIP_OPTIONS.map((opt) => (
          <label key={opt.value} className={`rel-option ${value === opt.value ? 'is-selected' : ''}`}>
            <input
              type="radio"
              name={name}
              value={opt.value}
              checked={value === opt.value}
              onChange={() => onChange(opt.value)}
            />
            <span className="rel-option__check" aria-hidden="true">
              {value === opt.value && <Check size={12} strokeWidth={3} />}
            </span>
            <span className="rel-option__label">{opt.label}</span>
            <span className="rel-option__hint">{opt.hint}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
