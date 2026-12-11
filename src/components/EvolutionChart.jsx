import { useState } from 'react';
import './EvolutionChart.css';

const W = 640;
const H = 220;
const PAD = { top: 24, right: 44, bottom: 30, left: 36 };
const shortDate = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short' });
const longDate = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long' });

// Courbe de la compatibilité du duo test après test (une seule série, axe 0-100 %).
// `points` : [{ id, date, percentage }] du plus ancien au plus récent.
export default function EvolutionChart({ points }) {
  const [hover, setHover] = useState(null);
  if (!points || points.length < 2) return null;

  const plotW = W - PAD.left - PAD.right;
  const plotH = H - PAD.top - PAD.bottom;
  const x = (i) => PAD.left + (points.length === 1 ? plotW / 2 : (i / (points.length - 1)) * plotW);
  const y = (v) => PAD.top + plotH - (Math.max(0, Math.min(100, v)) / 100) * plotH;
  const path = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(p.percentage).toFixed(1)}`).join(' ');
  const first = points[0];
  const last = points[points.length - 1];
  const delta = Math.round(last.percentage - first.percentage);
  // Étiquettes de dates : première, dernière, et quelques-unes entre les deux si la place le permet.
  const step = Math.max(1, Math.ceil(points.length / 5));
  const summary = `Compatibilité de ${Math.round(first.percentage)} % le ${longDate.format(new Date(first.date))} à ${Math.round(last.percentage)} % le ${longDate.format(new Date(last.date))}, sur ${points.length} tests.`;
  const hovered = hover != null ? points[hover] : null;

  return (
    <figure className="evolution-chart">
      <figcaption className="evolution-chart__caption">
        <span>Évolution de votre compatibilité</span>
        <span className={`evolution-chart__delta ${delta > 0 ? 'is-up' : delta < 0 ? 'is-down' : ''}`}>
          {delta > 0 ? `+${delta}` : delta < 0 ? `−${Math.abs(delta)}` : '0'} pt{Math.abs(delta) > 1 ? 's' : ''} depuis le {shortDate.format(new Date(first.date))}
        </span>
      </figcaption>
      <div className="evolution-chart__plot">
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={summary} onMouseLeave={() => setHover(null)}>
          {[0, 50, 100].map((v) => (
            <g key={v} className="evolution-chart__grid">
              <line x1={PAD.left} x2={W - PAD.right} y1={y(v)} y2={y(v)} />
              <text x={PAD.left - 8} y={y(v)} dy="0.32em" textAnchor="end">{v} %</text>
            </g>
          ))}
          {points.map((p, i) => ((i % step === 0 || i === points.length - 1) && (
            <text key={`d-${p.id}`} className="evolution-chart__xlabel" x={x(i)} y={H - 8} textAnchor={i === 0 ? 'start' : i === points.length - 1 ? 'end' : 'middle'}>
              {shortDate.format(new Date(p.date))}
            </text>
          )))}
          {hovered && <line className="evolution-chart__cross" x1={x(hover)} x2={x(hover)} y1={PAD.top} y2={PAD.top + plotH} />}
          <path className="evolution-chart__line" d={path} />
          {points.map((p, i) => (
            <circle key={p.id} className={`evolution-chart__dot ${hover === i ? 'is-active' : ''}`} cx={x(i)} cy={y(p.percentage)} r={hover === i ? 6 : 4.5} />
          ))}
          <text className="evolution-chart__end" x={x(points.length - 1) + 10} y={y(last.percentage)} dy="0.32em">
            {Math.round(last.percentage)} %
          </text>
          {/* Zones de survol plus larges que les points (souris, doigt et clavier). */}
          {points.map((p, i) => (
            <rect
              key={`hit-${p.id}`}
              className="evolution-chart__hit"
              x={x(i) - plotW / (points.length - 1) / 2}
              y={PAD.top}
              width={plotW / (points.length - 1)}
              height={plotH}
              tabIndex={0}
              aria-label={`${longDate.format(new Date(p.date))} : ${Math.round(p.percentage)} %`}
              onMouseEnter={() => setHover(i)}
              onFocus={() => setHover(i)}
              onBlur={() => setHover(null)}
              onTouchStart={() => setHover(i)}
            />
          ))}
        </svg>
        {hovered && (
          <div
            className="evolution-chart__tooltip"
            style={{ left: `${(x(hover) / W) * 100}%`, top: `${(y(hovered.percentage) / H) * 100}%` }}
            role="status"
          >
            <strong>{Math.round(hovered.percentage)} %</strong>
            <span>{longDate.format(new Date(hovered.date))}</span>
          </div>
        )}
      </div>
    </figure>
  );
}
