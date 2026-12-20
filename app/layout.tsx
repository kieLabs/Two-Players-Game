import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL('https://play.gamerkie.com'),
  title: { default: 'Two Players Game — Volume 2 (50 New Games) | Gamerkie Present', template: '%s | Gamerkie Present' },
  description: 'Explore 50 original two-player browser games from Gamerkie Present. Play together on one device or challenge Smart AI on desktop and mobile.',
  applicationName: 'Gamerkie Present',
  alternates: { canonical: 'https://play.gamerkie.com/' },
  openGraph: { title: 'Two Players Game — Volume 2 (50 New Games)', description: 'Fifty original local multiplayer and Smart AI browser games.', url: 'https://play.gamerkie.com/', siteName: 'Gamerkie Present', type: 'website' },
  twitter: { card: 'summary_large_image', title: 'Two Players Game — Volume 2 (50 New Games)', description: 'Fifty original multiplayer browser games by Gamerkie Present.' },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
