// Carte image du résultat (1080 × 1350, format portrait des statuts et publications), dessinée dans un
// canvas : score, niveau et piliers. Aucun prénom n'y figure : la carte peut circuler sans gêner le partenaire.
const W = 1080;
const H = 1350;
const ACCENT = '#ff3d8a';
const TEXT = '#f7f1ea';
const MUTED = 'rgba(247, 241, 234, 0.62)';
const SERIF = 'Fraunces, Georgia, serif';
const SANS = '"Plus Jakarta Sans", system-ui, sans-serif';

function glow(ctx, x, y, r, color) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapLines(ctx, text, maxWidth) {
  const words = String(text).split(' ');
  const lines = [];
  let line = '';
  words.forEach((word) => {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  });
  if (line) lines.push(line);
  return lines;
}

/**
 * @param {{ percentage: number, levelLabel: string, title: string, pillars: {label: string, value: number}[], site: string }} data
 * @returns {Promise<Blob>}
 */
export async function renderResultImage({ percentage, levelLabel, title, pillars = [], site }) {
  if (document.fonts?.load) {
    await Promise.all([
      document.fonts.load(`500 120px ${SERIF}`),
      document.fonts.load(`italic 500 120px ${SERIF}`),
      document.fonts.load(`600 40px ${SANS}`),
    ]).catch(() => {});
  }

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // Fond nuit + halos rose et bleu, comme l'application.
  ctx.fillStyle = '#0b0712';
  ctx.fillRect(0, 0, W, H);
  glow(ctx, 180, 120, 620, 'rgba(255, 61, 138, 0.30)');
  glow(ctx, 960, 1180, 640, 'rgba(107, 141, 245, 0.24)');

  // Marque.
  ctx.textBaseline = 'middle';
  ctx.fillStyle = ACCENT;
  ctx.beginPath();
  ctx.arc(96, 104, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = TEXT;
  ctx.font = `700 26px ${SANS}`;
  ctx.textAlign = 'center';
  ctx.fillText('♥', 96, 106);
  ctx.textAlign = 'left';
  ctx.font = `700 40px ${SANS}`;
  ctx.fillText('CoupleMatch', 140, 106);

  // Titre.
  ctx.font = `500 56px ${SERIF}`;
  ctx.fillStyle = TEXT;
  ctx.textAlign = 'center';
  wrapLines(ctx, title, W - 200).slice(0, 2).forEach((line, i) => ctx.fillText(line, W / 2, 236 + i * 68));

  // Anneau du score.
  const cx = W / 2;
  const cy = 560;
  const r = 200;
  ctx.lineCap = 'round';
  ctx.lineWidth = 30;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
  const ring = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
  ring.addColorStop(0, '#ff3d8a');
  ring.addColorStop(0.5, '#c668d9');
  ring.addColorStop(1, '#6b8df5');
  ctx.strokeStyle = ring;
  ctx.beginPath();
  const pct = Math.max(0, Math.min(100, percentage));
  ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * pct) / 100);
  ctx.stroke();

  ctx.fillStyle = TEXT;
  ctx.font = `500 150px ${SERIF}`;
  ctx.fillText(`${Math.round(pct)}`, cx - 20, cy - 6);
  const numberWidth = ctx.measureText(`${Math.round(pct)}`).width;
  ctx.font = `500 64px ${SERIF}`;
  ctx.textAlign = 'left';
  ctx.fillText('%', cx - 20 + numberWidth / 2 + 6, cy - 34);
  ctx.textAlign = 'center';
  ctx.font = `600 30px ${SANS}`;
  ctx.fillStyle = MUTED;
  ctx.fillText('compatibles', cx, cy + 92);

  // Niveau.
  ctx.font = `italic 500 52px ${SERIF}`;
  ctx.fillStyle = ACCENT;
  ctx.fillText(levelLabel, cx, 852);

  // Piliers (4 au plus) : barres fines, valeur au bout.
  const shown = pillars.slice(0, 4);
  const barX = 150;
  const barW = W - 2 * barX - 90;
  shown.forEach((p, i) => {
    const y = 936 + i * 64;
    ctx.textAlign = 'left';
    ctx.font = `600 28px ${SANS}`;
    ctx.fillStyle = TEXT;
    ctx.fillText(p.label, barX, y);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    roundRect(ctx, barX, y + 22, barW, 10, 5);
    ctx.fill();
    ctx.fillStyle = ACCENT;
    roundRect(ctx, barX, y + 22, Math.max(10, (barW * Math.max(0, Math.min(100, p.value))) / 100), 10, 5);
    ctx.fill();
    ctx.textAlign = 'right';
    ctx.font = `600 28px ${SANS}`;
    ctx.fillStyle = TEXT;
    ctx.fillText(`${Math.round(p.value)} %`, W - barX, y + 26);
  });

  // Appel à l'action.
  ctx.textAlign = 'center';
  ctx.font = `600 30px ${SANS}`;
  ctx.fillStyle = MUTED;
  ctx.fillText('Faites le test à deux sur', cx, H - 116);
  ctx.font = `700 34px ${SANS}`;
  ctx.fillStyle = TEXT;
  ctx.fillText(site, cx, H - 68);

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Image impossible à créer'))), 'image/png');
  });
}

export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
