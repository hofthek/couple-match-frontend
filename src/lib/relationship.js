// Statut de la relation : il adapte le ton des résultats.
// Les deux personnes qui apprennent à se connaître lisent « points d'accord » et
// « sujets à aborder », pas un verdict sur leur couple.

export const RELATIONSHIP_OPTIONS = [
  {
    value: 'exploring',
    label: 'On apprend à se connaître',
    short: 'En découverte',
    hint: 'Vous vous fréquentez et voulez voir si vous êtes faits pour avancer ensemble.',
  },
  { value: 'couple', label: 'En couple', short: 'En couple', hint: 'Vous êtes ensemble et voulez mieux vous comprendre.' },
  { value: 'engaged', label: 'Fiancés', short: 'Fiancés', hint: 'Vous préparez votre engagement.' },
  { value: 'married', label: 'Mariés', short: 'Mariés', hint: 'Vous voulez prendre soin de votre union.' },
];

export function relationshipLabel(value) {
  return RELATIONSHIP_OPTIONS.find((o) => o.value === value)?.short ?? 'En couple';
}

const COUPLE_TONE = {
  levels: {
    strong: 'Très forte compatibilité',
    solid: 'Solide',
    fragile: 'Fragile',
    weak: 'Faible',
  },
  strengthsTitle: 'Vos forces communes',
  strengthsSub: 'Là où vous résonnez naturellement.',
  sensitiveTitle: 'À explorer ensemble',
  sensitiveSub: 'Des zones à creuser, sans jugement.',
  adviceTitle: 'Conseils personnalisés',
  adviceSub: (n) => `${n} idée${n > 1 ? 's' : ''} pour cultiver votre lien.`,
  shareText: (pct, level) => `Notre compatibilité de couple : ${pct}% — ${level}`,
};

const EXPLORING_TONE = {
  levels: {
    strong: 'Très en phase',
    solid: 'Bien en phase',
    fragile: 'Des différences à explorer',
    weak: 'Des visions différentes, à en parler',
  },
  strengthsTitle: "Vos points d'accord",
  strengthsSub: 'Là où vous vous retrouvez déjà.',
  sensitiveTitle: 'Les sujets à aborder avant de vous engager',
  sensitiveSub: 'Mieux vaut en parler tôt, avec curiosité et sans jugement.',
  adviceTitle: 'Pistes pour mieux vous connaître',
  adviceSub: (n) => `${n} idée${n > 1 ? 's' : ''} pour en parler ensemble.`,
  shareText: (pct) => `On a testé notre compatibilité sur CoupleMatch : ${pct}%`,
};

export function resultTone(relationshipStatus) {
  return relationshipStatus === 'exploring' ? EXPLORING_TONE : COUPLE_TONE;
}
