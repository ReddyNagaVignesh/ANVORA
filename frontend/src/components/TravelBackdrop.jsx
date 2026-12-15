import { useMemo, useSyncExternalStore } from 'react';

const reduceQuery = typeof window !== 'undefined' ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
const subscribe = (cb) => {
  reduceQuery?.addEventListener('change', cb);
  return () => reduceQuery?.removeEventListener('change', cb);
};
const useReducedMotion = () => useSyncExternalStore(subscribe, () => Boolean(reduceQuery?.matches), () => false);

/** Concentric wobbly rings around a point, like contour lines on a survey map. */
function contourRings(cx, cy, base, rings, seed) {
  const paths = [];
  for (let r = 1; r <= rings; r += 1) {
    const pts = [];
    for (let i = 0; i <= 72; i += 1) {
      const t = (i / 72) * Math.PI * 2;
      const wobble = 1 + 0.14 * Math.sin(3 * t + seed + r * 0.35) + 0.07 * Math.sin(5 * t + seed * 2 - r * 0.2) + 0.04 * Math.sin(9 * t + seed);
      const rad = base * r * wobble;
      pts.push(`${(cx + Math.cos(t) * rad * 1.25).toFixed(1)},${(cy + Math.sin(t) * rad).toFixed(1)}`);
    }
    paths.push(`M${pts.join(' L')}Z`);
  }
  return paths;
}

const ROUTE = 'M -40 860 C 260 700, 420 900, 640 640 S 1000 300, 1240 360 S 1500 160, 1660 120';
const RAIL = 'M -40 300 C 200 340, 380 220, 560 280 S 900 520, 1120 480 S 1420 620, 1660 560';

/**
 * Fixed, faint "survey map" behind every page: contour lines, a lat/long grid, a compass rose,
 * a dotted rail line and a small plane flying a dashed route. Purely decorative.
 */
export default function TravelBackdrop() {
  const reduce = useReducedMotion();
  const contours = useMemo(
    () => [...contourRings(1320, 230, 34, 9, 1.3), ...contourRings(260, 760, 30, 8, 4.1), ...contourRings(820, 980, 40, 6, 2.2)],
    []
  );

  return (
    <div className="travel-backdrop pointer-events-none fixed inset-0 -z-10 overflow-hidden" aria-hidden="true">
      <svg className="size-full" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice">
        <defs>
          <pattern id="tb-grid" width="160" height="160" patternUnits="userSpaceOnUse">
            <path d="M160 0H0V160" fill="none" className="tb-grid" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width="1600" height="1000" fill="url(#tb-grid)" />

        {/* Degree marks along the edges, like a printed map border */}
        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => (
          <text key={`x${i}`} x={i * 160 + 4} y="14" className="tb-label">{68 + i * 3}°E</text>
        ))}
        {[1, 2, 3, 4, 5].map((i) => (
          <text key={`y${i}`} x="6" y={i * 160 - 4} className="tb-label">{36 - i * 5}°N</text>
        ))}

        <g className="tb-contour" fill="none" strokeWidth="1">
          {contours.map((d, i) => <path key={i} d={d} />)}
        </g>

        {/* Rail line: a solid line with cross ties */}
        <path d={RAIL} fill="none" className="tb-rail" strokeWidth="1.2" />
        <path d={RAIL} fill="none" className="tb-rail" strokeWidth="7" strokeDasharray="1.2 14" />

        {/* Flight route */}
        <path id="tb-route" d={ROUTE} fill="none" className="tb-route" strokeWidth="1.5" strokeDasharray="2 9" strokeLinecap="round" />
        <circle cx="640" cy="640" r="5" className="tb-pin" />
        <circle cx="1240" cy="360" r="5" className="tb-pin" />

        {!reduce && (
          <g className="tb-plane">
            <path d="M14 0 L-8 -10 L-4 0 L-8 10 Z M-2 0 L-12 -4 L-12 4 Z" />
            <animateMotion dur="48s" repeatCount="indefinite" rotate="auto">
              <mpath href="#tb-route" />
            </animateMotion>
          </g>
        )}

        {/* Compass rose */}
        <g transform="translate(1480 880)" className="tb-compass">
          <circle r="54" fill="none" strokeWidth="1" />
          <circle r="44" fill="none" strokeWidth="0.6" strokeDasharray="2 4" />
          <path d="M0 -62 L7 0 L0 62 L-7 0 Z" />
          <path d="M-62 0 L0 -6 L62 0 L0 6 Z" opacity="0.6" />
          <text y="-68" textAnchor="middle" className="tb-label">N</text>
        </g>
      </svg>
    </div>
  );
}
