import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import { MotionRoot } from '@/components/motion/MotionRoot';
import { BootMark } from '@/components/site/BootMark';
import { BOOT_GUARD } from '@/lib/boot';
import { site } from '@/lib/site';
import './globals.css';

// Both fonts are self-hosted variable files (SIL OFL 1.1, see ./fonts/README.md).
const fraunces = localFont({
  src: './fonts/fraunces-latin-opsz-normal.woff2',
  variable: '--font-fraunces',
  weight: '100 900',
  display: 'swap',
  adjustFontFallback: 'Times New Roman',
});

const hanken = localFont({
  src: './fonts/hanken-grotesk-latin-wght-normal.woff2',
  variable: '--font-hanken',
  weight: '100 900',
  display: 'swap',
  adjustFontFallback: 'Arial',
});

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: site.title, template: `%s — ${site.name}` },
  description: site.description,
  applicationName: site.name,
  alternates: { canonical: '/' },
  openGraph: {
    type: 'website',
    locale: site.locale,
    siteName: site.name,
    title: site.title,
    description: site.description,
    url: '/',
  },
  twitter: { card: 'summary_large_image', title: site.title, description: site.description },
};

export const viewport: Viewport = {
  themeColor: '#0b0907',
  colorScheme: 'dark',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    // suppressHydrationWarning: the boot guard sets data-js on <html> before React hydrates.
    <html lang="es" className={`${fraunces.variable} ${hanken.variable}`} suppressHydrationWarning>
      <head>
        {/* Runs while the HTML is parsed, before the first paint. See src/lib/boot.ts. */}
        <script dangerouslySetInnerHTML={{ __html: BOOT_GUARD }} />
      </head>
      <body>
        <a className="skip-link" href="#contenido">
          Saltar al contenido
        </a>
        <BootMark />
        {children}
        <MotionRoot />
      </body>
    </html>
  );
}
