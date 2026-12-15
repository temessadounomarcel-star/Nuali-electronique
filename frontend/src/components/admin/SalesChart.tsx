import { useState } from 'react';
import type { Dashboard } from '@/types/api';
import { prix, versDate } from '@/utils/format';

type Vente = Dashboard['sales'][number];
const jour = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short' });

/**
 * Chiffre d'affaires quotidien (30 jours) : une série, barres fines ancrées sur la ligne de base,
 * infobulle au survol / focus clavier, vue tableau accessible.
 */
export function SalesChart({ data }: { data: Vente[] }) {
  const [survol, setSurvol] = useState<number | null>(null);
  const [tableau, setTableau] = useState(false);
  const max = Math.max(1, ...data.map((d) => Number(d.amount)));
  const W = 600;
  const H = 180;
  const pas = W / Math.max(1, data.length);
  const largeur = Math.max(4, Math.min(14, pas - 4));
  const total = data.reduce((s, d) => s + Number(d.amount), 0);
  const actif = survol !== null ? data[survol] : null;

  return (
    <div>
      <div className="mb-3 flex items-center justify-between gap-3">
        <p className="text-muted text-sm">
          Total 30 jours : <span className="text-fg font-semibold">{prix(total)}</span>
        </p>
        <button
          type="button"
          className="text-primary-ink text-xs font-medium hover:underline"
          onClick={() => setTableau(!tableau)}
          aria-pressed={tableau}
        >
          {tableau ? 'Voir le graphique' : 'Voir le tableau'}
        </button>
      </div>
      {tableau ? (
        <div className="max-h-64 overflow-y-auto text-sm">
          <table className="w-full">
            <thead className="text-muted">
              <tr>
                <th className="text-left font-medium">Jour</th>
                <th className="text-right font-medium">Commandes</th>
                <th className="text-right font-medium">Montant</th>
              </tr>
            </thead>
            <tbody>
              {data.map((d) => (
                <tr key={d.day} className="border-line border-t">
                  <td className="py-1">{jour.format(versDate(d.day))}</td>
                  <td className="text-right tabular-nums">{d.orders}</td>
                  <td className="text-right tabular-nums">{prix(d.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="relative">
          <svg
            viewBox={`0 0 ${W} ${H + 22}`}
            className="w-full"
            role="img"
            aria-label={`Chiffre d'affaires des 30 derniers jours, total ${prix(total)}`}
          >
            {[0.5, 1].map((t) => (
              <line
                key={t}
                x1={0}
                x2={W}
                y1={H - (H - 8) * t}
                y2={H - (H - 8) * t}
                stroke="var(--nu-line)"
                strokeWidth={1}
              />
            ))}
            <text x={0} y={10} className="fill-muted text-[10px]">
              {prix(max)}
            </text>
            {data.map((d, i) => {
              const v = Number(d.amount);
              const h = v > 0 ? Math.max(3, (v / max) * (H - 8)) : 0;
              const x = i * pas + (pas - largeur) / 2;
              const r = Math.min(4, largeur / 2, h);
              return (
                <g key={d.day}>
                  {h > 0 && (
                    <path
                      d={`M${x},${H} V${H - h + r} Q${x},${H - h} ${x + r},${H - h} H${x + largeur - r} Q${x + largeur},${H - h} ${x + largeur},${H - h + r} V${H} Z`}
                      fill="var(--nu-primary)"
                      opacity={survol === null || survol === i ? 1 : 0.4}
                    />
                  )}
                  <rect
                    x={i * pas}
                    y={0}
                    width={pas}
                    height={H}
                    fill="transparent"
                    tabIndex={0}
                    onMouseEnter={() => setSurvol(i)}
                    onMouseLeave={() => setSurvol(null)}
                    onFocus={() => setSurvol(i)}
                    onBlur={() => setSurvol(null)}
                    aria-label={`${jour.format(versDate(d.day))} : ${prix(d.amount)}, ${d.orders} commande(s)`}
                  />
                  {/* Une date tous les 7 jours en partant du dernier jour : pas de chevauchement en fin d'axe ;
                      les dates aux extrémités sont alignées sur le bord pour ne pas être rognées. */}
                  {(data.length - 1 - i) % 7 === 0 && (
                    <text
                      x={i === data.length - 1 ? W : i === 0 ? 0 : i * pas + pas / 2}
                      y={H + 16}
                      textAnchor={i === data.length - 1 ? 'end' : i === 0 ? 'start' : 'middle'}
                      className="fill-muted text-[10px]"
                    >
                      {jour.format(versDate(d.day))}
                    </text>
                  )}
                </g>
              );
            })}
            <line x1={0} x2={W} y1={H} y2={H} stroke="var(--nu-muted)" strokeOpacity={0.5} strokeWidth={1} />
          </svg>
          {actif && survol !== null && (
            <div
              className="card shadow-card pointer-events-none absolute top-0 z-10 px-3 py-2 text-xs"
              style={{ left: `${Math.min(80, Math.max(0, ((survol + 0.5) / data.length) * 100 - 10))}%` }}
              role="status"
            >
              <p className="font-semibold">{jour.format(versDate(actif.day))}</p>
              <p className="tabular-nums">{prix(actif.amount)}</p>
              <p className="text-muted">
                {actif.orders} commande{actif.orders > 1 ? 's' : ''}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
