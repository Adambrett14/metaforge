import type { Metadata } from 'next';
import { ProviderSession } from '@/components/providers/ProviderSession';
import './globals.css';

const title = 'MetaForge | AI Co-Worker Blueprint Studio';
const description = 'Turn a task into a system prompt, test your assistant in a conversation, and export the blueprint as Markdown or JSON.';

export const metadata: Metadata = {
  title,
  description,
  openGraph: { title, description, siteName: 'MetaForge', type: 'website' },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* This shared App Router layout loads the stylesheet on every page. */}
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=IBM+Plex+Sans:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="arcane-bg text-ink font-sans antialiased min-h-screen">
        <ProviderSession>{children}</ProviderSession>
      </body>
    </html>
  );
}
