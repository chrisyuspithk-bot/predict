import type { Metadata } from 'next';
import './globals.css';
import { UserProvider } from '@/components/UserContext';
import { Navbar } from '@/components/Navbar';

export const metadata: Metadata = {
  title: 'Predict — Prediction Markets',
  description: 'Trade on the outcome of real-world events',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen">
        <UserProvider>
          <Navbar />
          <main>{children}</main>
        </UserProvider>
      </body>
    </html>
  );
}
