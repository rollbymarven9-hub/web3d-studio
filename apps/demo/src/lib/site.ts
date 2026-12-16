/** Site-wide constants. Set NEXT_PUBLIC_SITE_URL to the real origin before any deployment. */
export const site = {
  name: 'Orbe Atelier',
  product: 'Astrolabio N.º 7',
  title: 'Astrolabio N.º 7 — Orbe Atelier',
  description:
    'Lámpara cinética de siete anillos de latón macizo que giran alrededor de un núcleo de luz cálida. Hecha por encargo, numerada y firmada.',
  url: process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:4173',
  locale: 'es_ES',
  /** Fictional address on the reserved .example TLD: it can never reach a real mailbox. */
  email: 'atelier@orbe.example',
} as const;
