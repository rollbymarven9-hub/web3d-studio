/**
 * Still image of the lamp, drawn in SVG.
 *
 * It is what visitors see before the 3D scene is ready, and the whole visual for anyone who
 * prefers reduced motion, has no WebGL, or asked the browser to save data. It follows the
 * selected finish through the `--finish` custom property set on the story section.
 */

const RINGS: ReadonlyArray<{ r: number; squash: number; turn: number; width: number }> = [
  { r: 92, squash: 0.34, turn: 18, width: 9 },
  { r: 128, squash: 0.78, turn: -52, width: 9 },
  { r: 164, squash: 0.22, turn: 74, width: 8.5 },
  { r: 200, squash: 0.62, turn: 31, width: 8.5 },
  { r: 236, squash: 0.9, turn: -18, width: 8 },
  { r: 272, squash: 0.4, turn: -66, width: 8 },
  { r: 308, squash: 0.7, turn: 52, width: 7.5 },
];

export function Poster({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="-400 -400 800 800" role="presentation" focusable="false">
      <defs>
        <radialGradient id="orbe-halo">
          <stop offset="0" stopColor="#ffe2aa" stopOpacity="0.95" />
          <stop offset="0.16" stopColor="#ffbe6e" stopOpacity="0.5" />
          <stop offset="0.5" stopColor="#ff9646" stopOpacity="0.12" />
          <stop offset="1" stopColor="#ff8c3c" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="orbe-metal" gradientUnits="userSpaceOnUse" x1="-320" y1="-320" x2="320" y2="320">
          <stop offset="0" style={{ stopColor: 'color-mix(in srgb, var(--finish) 55%, white)' }} />
          <stop offset="0.38" style={{ stopColor: 'var(--finish)' }} />
          <stop offset="0.7" style={{ stopColor: 'color-mix(in srgb, var(--finish) 42%, black)' }} />
          <stop offset="1" style={{ stopColor: 'color-mix(in srgb, var(--finish) 82%, white)' }} />
        </linearGradient>
      </defs>
      <circle r="260" fill="url(#orbe-halo)" />
      <g fill="none" stroke="url(#orbe-metal)" strokeLinecap="round">
        {RINGS.map((ring) => (
          <ellipse
            key={ring.r}
            rx={ring.r}
            ry={ring.r * ring.squash}
            strokeWidth={ring.width}
            transform={`rotate(${ring.turn})`}
          />
        ))}
      </g>
      <g fill="#ffd9a0">
        {RINGS.map((ring) => {
          const angle = (ring.turn * Math.PI) / 180;
          return <circle key={ring.r} cx={ring.r * Math.cos(angle)} cy={ring.r * Math.sin(angle)} r="8" />;
        })}
      </g>
      <circle r="34" fill="#ffe9c4" />
    </svg>
  );
}
