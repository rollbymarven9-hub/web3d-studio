import { site } from '@/lib/site';
import { NAV_LINKS } from './Header';
import { Mark } from './Mark';

export function Footer() {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto grid w-full max-w-[92rem] gap-10 px-5 py-14 md:grid-cols-[1.4fr_1fr_1fr] md:px-10">
        <div>
          <p className="flex items-center gap-2.5 text-bone">
            <Mark className="size-7 text-brass" />
            <span className="font-display text-lg tracking-tight">{site.name}</span>
          </p>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-mute">
            {site.name} es una marca ficticia. Esta página es una demostración técnica de experiencia web 3D:
            ni el producto ni la dirección de contacto existen.
          </p>
        </div>

        <nav aria-label="Pie de página">
          <h2 className="font-sans text-xs font-medium tracking-[0.18em] text-mute uppercase">Secciones</h2>
          <ul className="mt-4 grid gap-2.5 text-sm">
            {NAV_LINKS.map((link) => (
              <li key={link.href}>
                <a className="nav-link text-bone" href={link.href}>
                  {link.label}
                </a>
              </li>
            ))}
            <li>
              <a className="nav-link text-bone" href="#encargo">
                Encargo
              </a>
            </li>
          </ul>
        </nav>

        <div>
          <h2 className="font-sans text-xs font-medium tracking-[0.18em] text-mute uppercase">Hecho con</h2>
          <ul className="mt-4 grid gap-2.5 text-sm text-mute">
            <li>Next.js, React y TypeScript</li>
            <li>Three.js con React Three Fiber</li>
            <li>GSAP ScrollTrigger y Lenis</li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
