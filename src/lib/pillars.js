// Noms affichés des piliers (l'API renvoie leur code).
const PILLAR_LABELS = {
  emotion: 'Émotions',
  values: 'Valeurs',
  vision: 'Vision',
  lifestyle: 'Quotidien',
};

export function pillarLabel(slug) {
  return PILLAR_LABELS[slug] || slug;
}
