import { site } from '@/lib/site';
import { Mark } from './Mark';

export const NAV_LINKS = [
  { href: '#manifiesto', label: 'Manifiesto' },
  { href: '#ficha', label: 'Ficha técnica' },
  { href: '#proceso', label: 'Proceso' },
] as const;

export function Header() {
  return (
    <header className="site-header" data-site-header>
      <div className="mx-auto flex h-16 w-full max-w-[92rem] items-center justify-between gap-6 px-5 md:h-20 md:px-10">
        <a href="#contenido" className="flex items-center gap-2.5 text-bone" aria-label={`${site.name}, ir al inicio`}>
          <Mark className="size-7 text-brass" />
          <span className="font-display text-lg tracking-tight">{site.name}</span>
        </a>

        <nav aria-label="Principal" className="hidden md:block">
          <ul className="flex items-center gap-9 text-sm text-mute">
            {NAV_LINKS.map((link) => (
              <li key={link.href}>
                <a className="nav-link" href={link.href}>
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <a className="button button-outline" href="#encargo">
          Reservar
        </a>
      </div>
    </header>
  );
}
