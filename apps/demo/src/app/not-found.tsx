import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = { title: 'Página no encontrada' };

export default function NotFound() {
  return (
    <main id="contenido" tabIndex={-1} className="grid min-h-svh place-items-center px-5 text-center">
      <div>
        <p className="eyebrow">Error 404</p>
        <h1 className="mt-5 text-title text-bone">Esta órbita no existe.</h1>
        <p className="mx-auto mt-5 max-w-md text-mute">La página que buscas se ha movido o nunca estuvo aquí.</p>
        <Link className="button button-solid mt-9" href="/">
          Volver al inicio
        </Link>
      </div>
    </main>
  );
}
