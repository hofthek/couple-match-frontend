import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import './Combobox.css';

const normalize = (s) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

/**
 * Liste déroulante qui se filtre en tapant : à employer partout à la place d'un <select>.
 * - liste complète à l'ouverture, recherche sur le libellé affiché (accents ignorés) ;
 * - les groupes restent visibles pendant la recherche ;
 * - clavier : flèches, Entrée pour choisir, Échap pour fermer.
 *
 * options : [{ value, label, group? }]
 */
export default function Combobox({
  id, label, options, value, onChange, placeholder = 'Rechercher…', required = false, disabled = false,
}) {
  const autoId = useId();
  const inputId = id || `cb-${autoId}`;
  const listId = `${inputId}-list`;
  const selected = options.find((o) => o.value === value) || null;

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const rootRef = useRef(null);
  const listRef = useRef(null);

  const filtered = useMemo(() => {
    const q = normalize(query.trim());
    return q ? options.filter((o) => normalize(o.label).includes(q)) : options;
  }, [options, query]);

  const close = useCallback(() => {
    setOpen(false);
    setQuery('');
  }, []);

  // Fermer au clic en dehors.
  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => { if (!rootRef.current?.contains(e.target)) close(); };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open, close]);

  // Garder l'option active visible.
  useEffect(() => {
    if (!open) return;
    listRef.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [active, open]);

  function openList() {
    if (disabled) return;
    setOpen(true);
    const idx = filtered.findIndex((o) => o.value === value);
    setActive(Math.max(0, idx));
  }

  function choose(option) {
    onChange(option.value);
    close();
  }

  function onKeyDown(e) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!open) return openList();
      setActive((i) => Math.min(filtered.length - 1, i + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((i) => Math.max(0, i - 1));
    } else if (e.key === 'Enter') {
      if (open && filtered[active]) {
        e.preventDefault();
        choose(filtered[active]);
      }
    } else if (e.key === 'Escape') {
      if (open) { e.preventDefault(); close(); }
    } else if (e.key === 'Tab') {
      close();
    }
  }

  // Rendu avec en-têtes de groupe, sans perdre l'index de chaque option.
  const rows = [];
  let lastGroup = null;
  filtered.forEach((o, index) => {
    if (o.group && o.group !== lastGroup) {
      rows.push(<li key={`g-${o.group}`} className="combobox__group" role="presentation">{o.group}</li>);
      lastGroup = o.group;
    }
    const isSelected = o.value === value;
    rows.push(
      <li
        key={o.value}
        id={`${inputId}-opt-${index}`}
        data-index={index}
        role="option"
        aria-selected={isSelected}
        className={`combobox__option ${index === active ? 'is-active' : ''} ${isSelected ? 'is-selected' : ''}`}
        onMouseDown={(e) => { e.preventDefault(); choose(o); }}
        onMouseEnter={() => setActive(index)}
      >
        <span>{o.label}</span>
        {isSelected && <Check size={14} aria-hidden="true" />}
      </li>,
    );
  });

  return (
    <div className={`combobox ${open ? 'is-open' : ''}`} ref={rootRef}>
      {label && <label htmlFor={inputId} className="combobox__label">{label}</label>}
      <div className="combobox__control">
        <input
          id={inputId}
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={open && filtered[active] ? `${inputId}-opt-${active}` : undefined}
          autoComplete="off"
          value={open ? query : (selected ? (selected.group ? `${selected.label} · ${selected.group}` : selected.label) : '')}
          placeholder={selected && open ? selected.label : placeholder}
          onChange={(e) => { setQuery(e.target.value); setActive(0); if (!open) setOpen(true); }}
          onFocus={openList}
          onClick={openList}
          onKeyDown={onKeyDown}
          required={required && !selected}
          disabled={disabled}
        />
        <ChevronDown size={16} className="combobox__chevron" aria-hidden="true" />
      </div>
      {open && (
        <ul id={listId} role="listbox" className="combobox__list" ref={listRef}>
          {rows.length ? rows : <li className="combobox__empty" role="presentation">Aucun résultat</li>}
        </ul>
      )}
    </div>
  );
}
