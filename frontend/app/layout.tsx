import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'CorE.dev – Habit Tracker',
  description: 'Ultimate monthly habit tracking system',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
