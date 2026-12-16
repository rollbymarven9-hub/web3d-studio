interface Spec {
  readonly value: number;
  readonly prefix?: string;
  readonly unit: string;
  readonly label: string;
  readonly detail: string;
}

const SPECS: readonly Spec[] = [
  { prefix: 'Ø', value: 62, unit: 'cm', label: 'Diámetro exterior', detail: 'También en 48 y 78 cm.' },
  { value: 2700, unit: 'K', label: 'Luz cálida regulable', detail: 'De 2200 a 3000 K, sin parpadeo.' },
  { value: 97, unit: 'CRI', label: 'Reproducción cromática', detail: 'Los colores, como a mediodía.' },
  { value: 18, unit: 'W', label: 'Consumo máximo', detail: 'Módulo LED reemplazable.' },
];

/** Technical drawing of the lamp seen from above: concentric rings and a dimension line. */
function Blueprint() {
  const radii = [34, 47, 60, 73, 86, 99, 112];
  return (
    <svg viewBox="0 0 280 280" className="blueprint" role="presentation" focusable="false">
      <g fill="none" stroke="currentColor" strokeWidth="1">
        {radii.map((radius) => (
          <circle key={radius} cx="140" cy="132" r={radius} pathLength="1" data-draw />
        ))}
      </g>
      <circle cx="140" cy="132" r="5" fill="currentColor" />
      <g stroke="currentColor" strokeWidth="0.75" opacity="0.7">
        <path d="M28 262h224M28 256v12M252 256v12" fill="none" />
        <path d="M28 132v124M252 132v124" fill="none" strokeDasharray="2 4" />
      </g>
    </svg>
  );
}

export function Specs() {
  return (
    <section id="ficha" aria-labelledby="ficha-titulo" className="section">
      <div className="mx-auto w-full max-w-[92rem] px-5 md:px-10">
        <div className="flex flex-wrap items-end justify-between gap-6" data-reveal>
          <div>
            <p className="eyebrow">Ficha técnica</p>
            <h2 id="ficha-titulo" className="mt-4 max-w-2xl text-title text-bone">
              Precisión de instrumento, calidez de vela.
            </h2>
          </div>
          <p className="max-w-sm leading-relaxed text-mute">
            Medidas de la versión de 62 cm. Cada pieza se ajusta a la altura de tu techo y al diámetro que
            elijas.
          </p>
        </div>

        <div className="mt-14 grid gap-4 md:grid-cols-2 lg:grid-cols-12">
          <article className="card lg:col-span-5 lg:row-span-2" data-spotlight data-reveal>
            <div className="flex h-full flex-col justify-between gap-8">
              <div className="flex items-start justify-between gap-6">
                <div>
                  {/* The big figure counts up, so it is hidden from assistive technology: the
                      heading carries the number instead, and every card is reachable by heading. */}
                  <p className="stat" aria-hidden="true">
                    <span data-count="7" style={{ minWidth: '1ch' }}>
                      7
                    </span>
                  </p>
                  <h3 className="mt-3 font-sans text-base font-medium tracking-normal text-bone">
                    <span className="sr-only">7 </span>Anillos de latón macizo
                  </h3>
                </div>
                <p className="eyebrow text-mute">Planta</p>
              </div>
              <Blueprint />
              <p className="text-sm leading-relaxed text-mute">
                Mecanizados uno a uno y equilibrados para girar con un solo dedo.
              </p>
            </div>
          </article>

          {SPECS.map((spec, index) => (
            <article
              key={spec.label}
              className={`card ${index % 3 === 0 ? 'lg:col-span-4' : 'lg:col-span-3'}`}
              data-spotlight
              data-reveal
            >
              <p className="stat" aria-hidden="true">
                {spec.prefix && <span className="stat-affix">{spec.prefix}</span>}
                {/* Reserve the final width so counting up never shifts the layout. */}
                <span data-count={spec.value} style={{ minWidth: `${String(spec.value).length}ch` }}>
                  {spec.value}
                </span>
                <span className="stat-affix">{spec.unit}</span>
              </p>
              <h3 className="mt-6 font-sans text-base font-medium tracking-normal text-bone">{spec.label}</h3>
              {/* The figure again, as fixed text: read right after the heading that names it. */}
              <p className="sr-only">
                {spec.value} {spec.unit}
              </p>
              <p className="mt-2 text-sm leading-relaxed text-mute">{spec.detail}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
