const STATEMENT =
  'No fabricamos lámparas en serie. Fabricamos un objeto que tarda ocho semanas en existir y décadas en dejar de sorprender.';

export function Manifesto() {
  return (
    <section id="manifiesto" aria-labelledby="manifiesto-titulo" className="section">
      <div className="mx-auto grid w-full max-w-[92rem] gap-10 px-5 md:px-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,3.2fr)]">
        <h2 id="manifiesto-titulo" className="eyebrow" data-reveal>
          Manifiesto
        </h2>
        <div>
          {/* The sentence is read once by assistive tech; the animated copy is decorative. */}
          <p className="font-display text-statement text-bone" data-words>
            <span className="sr-only">{STATEMENT}</span>
            <span aria-hidden="true">
              {STATEMENT.split(' ').map((word, index) => (
                <span key={index}>
                  <span data-word>{word}</span>{' '}
                </span>
              ))}
            </span>
          </p>
          <div className="mt-12 grid gap-8 text-mute md:grid-cols-2 md:gap-12" data-reveal>
            <p className="leading-relaxed">
              El Astrolabio nace del instrumento con el que durante siglos se midió el cielo. Lo hemos reducido
              a lo esencial: siete órbitas y una fuente de luz que no se ve, solo se intuye.
            </p>
            <p className="leading-relaxed">
              Cada anillo gira libre sobre su eje. Puedes alinearlos en un disco, abrirlos en una esfera o
              dejar que el aire de la habitación decida por ti.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
