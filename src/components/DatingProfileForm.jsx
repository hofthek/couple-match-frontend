import { useMemo, useState } from 'react';
import { Check, Loader2, ShieldCheck } from 'lucide-react';
import api from '../api/client';
import Combobox from './Combobox';
import { cityOptions } from '../lib/datingStatus';
import { useToast } from './useToast';
import './RelationshipPicker.css';

function ChoiceGroup({ legend, name, options, value, onChange }) {
  return (
    <fieldset className="rel-picker">
      <legend className="rel-picker__legend">{legend}</legend>
      <div className="rel-picker__grid dating-choices">
        {Object.entries(options).map(([key, label]) => (
          <label key={key} className={`rel-option ${value === key ? 'is-selected' : ''}`}>
            <input type="radio" name={name} value={key} checked={value === key} onChange={() => onChange(key)} required />
            <span className="rel-option__check" aria-hidden="true">
              {value === key && <Check size={12} strokeWidth={3} />}
            </span>
            <span className="rel-option__label">{label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export default function DatingProfileForm({ options, profile, onSaved }) {
  const toast = useToast();
  const isNew = !profile;
  const [form, setForm] = useState(() => ({
    birth_date: profile?.birth_date || '',
    gender: profile?.gender || '',
    seeking: profile?.seeking || '',
    age_min: profile?.age_min ?? 25,
    age_max: profile?.age_max ?? 40,
    place: profile ? `${profile.country}|${profile.city}` : '',
    wider_area: profile?.wider_area ?? false,
    bio: profile?.bio || '',
    visible: profile?.visible ?? true,
    consent: false,
  }));
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const cities = useMemo(() => cityOptions(options.countries), [options.countries]);
  const set = (key) => (value) => setForm((f) => ({ ...f, [key]: value }));
  const maxBirth = new Date();
  maxBirth.setFullYear(maxBirth.getFullYear() - options.min_age);

  async function submit(e) {
    e.preventDefault();
    if (!form.place) {
      setErrors({ city: ['Choisissez votre ville.'] });
      return;
    }
    const [country, city] = form.place.split('|');
    setSaving(true);
    setErrors({});
    try {
      const { data } = await api.put('/dating/profile', {
        birth_date: form.birth_date,
        gender: form.gender,
        seeking: form.seeking,
        age_min: Number(form.age_min),
        age_max: Number(form.age_max),
        country,
        city,
        wider_area: form.wider_area,
        bio: form.bio,
        visible: form.visible,
        ...(isNew ? { consent: form.consent } : {}),
      });
      toast.success(data.message);
      onSaved(data.data);
    } catch (err) {
      const res = err.response?.data;
      if (res?.errors && !res.errors.code) setErrors(res.errors);
      toast.error(res?.message || 'Impossible d\'enregistrer le profil');
    } finally {
      setSaving(false);
    }
  }

  const fieldError = (key) => errors[key]?.[0] && <span className="dating-field__error">{errors[key][0]}</span>;

  return (
    <form className="card dating-form" onSubmit={submit} noValidate={false}>
      <div className="dating-form__row">
        <label className="dating-field">
          Date de naissance
          <input
            type="date"
            value={form.birth_date}
            max={maxBirth.toISOString().slice(0, 10)}
            onChange={(e) => set('birth_date')(e.target.value)}
            required
          />
          <span className="dating-field__hint">Seul votre âge est affiché. Réservé aux {options.min_age} ans et plus.</span>
          {fieldError('birth_date')}
        </label>

        <div className="dating-field">
          <Combobox
            label="Ville"
            options={cities}
            value={form.place}
            onChange={set('place')}
            placeholder="Tapez le nom de votre ville"
            required
          />
          {fieldError('city')}
        </div>
      </div>

      <ChoiceGroup legend="Vous êtes" name="gender" options={options.genders} value={form.gender} onChange={set('gender')} />
      <ChoiceGroup legend="Vous souhaitez rencontrer" name="seeking" options={options.seeking} value={form.seeking} onChange={set('seeking')} />

      <div className="dating-form__row">
        <fieldset className="dating-field dating-ages">
          <legend>Âge des personnes proposées</legend>
          <div>
            <label>
              <span className="sr-only">Âge minimum</span>
              <input type="number" min={options.min_age} max={options.max_age} value={form.age_min}
                onChange={(e) => set('age_min')(e.target.value)} required />
            </label>
            <span aria-hidden="true">à</span>
            <label>
              <span className="sr-only">Âge maximum</span>
              <input type="number" min={options.min_age} max={options.max_age} value={form.age_max}
                onChange={(e) => set('age_max')(e.target.value)} required />
            </label>
            <span>ans</span>
          </div>
          {fieldError('age_min')}{fieldError('age_max')}
        </fieldset>

        <label className="dating-check">
          <input type="checkbox" checked={form.wider_area} onChange={(e) => set('wider_area')(e.target.checked)} />
          <span>Me proposer aussi des personnes d'autres villes du pays</span>
        </label>
      </div>

      <label className="dating-field">
        Quelques mots sur vous <span className="dating-field__optional">(facultatif)</span>
        <textarea
          rows={3}
          maxLength={options.bio_max}
          value={form.bio}
          onChange={(e) => set('bio')(e.target.value)}
          placeholder="Ce qui compte pour vous, ce que vous aimez faire, ce que vous cherchez…"
        />
        <span className="dating-field__hint">
          {form.bio.length}/{options.bio_max} · Pas de numéro de téléphone ni d'adresse : vous les donnerez quand vous le déciderez.
        </span>
        {fieldError('bio')}
      </label>

      {!isNew && (
        <label className="dating-check">
          <input type="checkbox" checked={form.visible} onChange={(e) => set('visible')(e.target.checked)} />
          <span>Mon profil est proposé aux autres (décochez pour faire une pause)</span>
        </label>
      )}

      {isNew && (
        <div className="dating-consent">
          <ShieldCheck size={18} aria-hidden="true" />
          <label className="dating-check">
            <input type="checkbox" checked={form.consent} onChange={(e) => set('consent')(e.target.checked)} required />
            <span>
              J'ai {options.min_age} ans ou plus. J'accepte que mon prénom, mon âge, ma ville, ma présentation et mon score
              de compatibilité soient montrés aux personnes qui correspondent à mes critères, et que mon genre et les
              personnes que je souhaite rencontrer servent à choisir ces propositions. Je peux supprimer ce profil à tout moment.
            </span>
          </label>
          {fieldError('consent')}
        </div>
      )}

      <button type="submit" className="btn btn-primary" disabled={saving || (isNew && !form.consent)}>
        {saving && <Loader2 size={16} className="spin" />}
        {isNew ? 'Créer mon profil de rencontre' : 'Enregistrer'}
      </button>
    </form>
  );
}
