import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import { NextIntlClientProvider } from 'next-intl';
import { getLocale, getMessages } from 'next-intl/server';
import './globals.css';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'ConnectNear — Find People Nearby',
  description: 'A location-based dating and social discovery platform.',
  manifest: '/manifest.json',
  openGraph: {
    title: 'ConnectNear',
    description: 'Discover and connect with people nearby.',
    type: 'website',
  },
};

export const viewport: Viewport = {
  themeColor: '#e05585',
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale();
  const messages = await getMessages();

  return (
    <html lang={locale} suppressHydrationWarning>
      <body className={inter.className}>
        <NextIntlClientProvider messages={messages}>
          {children}
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
