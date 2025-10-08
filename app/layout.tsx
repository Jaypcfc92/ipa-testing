import type { Metadata } from 'next';
import React from 'react';
import '@/styles/globals.css';

export const metadata: Metadata = {
  title: 'IPA',
  description: 'Migration Campaign',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang='es'>
      <body>{children}</body>
    </html>
  );
}
