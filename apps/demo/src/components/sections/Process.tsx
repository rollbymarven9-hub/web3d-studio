const STEPS = [
  {
    title: 'Dibujo',
    body: 'Definimos contigo diámetro, acabado y altura de suspensión sobre un plano a escala de tu espacio.',
  },
  {
    title: 'Torneado',
    body: 'Cada anillo se tornea en latón macizo con una tolerancia de cinco centésimas de milímetro.',
  },
  {
    title: 'Pulido',
    body: 'Cinco granos de lija, pulido a mano y un sellado de cera microcristalina que protege el brillo.',
  },
  {
    title: 'Firma',
    body: 'Montaje, numeración y firma. Viaja en una caja de abedul hecha a su medida.',
  },
] as const;

export function Process() {
  return (
    <section id="proceso" aria-labelledby="proceso-titulo" className="section">
      <div className="mx-auto w-full max-w-[92rem] px-5 md:px-10">
        <div data-reveal>
          <p className="eyebrow">Proceso</p>
          <h2 id="proceso-titulo" className="mt-4 max-w-3xl text-title text-bone">
            Ocho semanas, cuatro manos, ninguna prisa.
          </h2>
        </div>

        <div className="mt-16 h-px w-full origin-left bg-brass/70" data-grow-x aria-hidden="true" />
        <ol className="grid gap-x-8 gap-y-12 pt-10 md:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((step, index) => (
            <li key={step.title} data-reveal>
              <p className="font-display text-sm text-brass tabular-nums" aria-hidden="true">
                {String(index + 1).padStart(2, '0')}
              </p>
              <h3 className="mt-4 text-3xl text-bone">{step.title}</h3>
              <p className="mt-4 max-w-xs leading-relaxed text-mute">{step.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
