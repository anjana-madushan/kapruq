import type { Metadata } from 'next';
import { Geist_Mono, Poppins } from 'next/font/google';
import './globals.css';
import { ShoppingProvider } from '@/context/ShoppingProvider';

// Poppins isn't a variable font, so each weight is a separate file: load only those the UI
// uses (400 body, 500 font-medium, 600 font-semibold, 700 font-bold / Markdown **bold**).
const poppins = Poppins({
  variable: '--font-poppins',
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  display: 'swap',
});
const geistMono = Geist_Mono({ variable: '--font-geist-mono', subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'KapruQ — Your Sri Lankan Shopping Concierge',
  description: 'AI-powered shopping assistant for Kapruka. Discover, compare, and order with ease.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${poppins.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="h-full">
        <ShoppingProvider>{children}</ShoppingProvider>
      </body>
    </html>
  );
}
