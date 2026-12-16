import { site } from '@/lib/site';

export function Commission() {
  return (
    <section id="encargo" aria-labelledby="encargo-titulo" className="section">
      <div className="mx-auto w-full max-w-[92rem] px-5 md:px-10">
        <div className="commission" data-spotlight data-reveal>
          <p className="eyebrow">Encargo</p>
          <h2 id="encargo-titulo" className="mx-auto mt-5 max-w-3xl text-display text-bone">
            Reserva tu Astrolabio.
          </h2>
          <p className="mx-auto mt-6 max-w-xl leading-relaxed text-mute">
            Cuéntanos dónde va a vivir. En 48 horas te enviamos una propuesta con plano a escala, acabado y
            fecha de entrega.
          </p>
          <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
            <a
              className="button button-solid"
              href={`mailto:${site.email}?subject=${encodeURIComponent(`Encargo ${site.product}`)}`}
            >
              Escribir al atelier
            </a>
            <a className="button button-quiet" href="#historia">
              Volver a verla
            </a>
          </div>
          <p className="mt-8 text-xs tracking-wide text-mute">Fabricamos doce piezas al mes. Cada una numerada y firmada.</p>
        </div>
      </div>
    </section>
  );
}
