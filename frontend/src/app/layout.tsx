import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Chupchap — Herald College Kathmandu',
  description: 'Cryptographically decoupled pseudonymous campus reporting and peer-reviewed notes platform.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
