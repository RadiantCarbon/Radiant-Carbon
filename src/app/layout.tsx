import type { Metadata } from 'next';
import { Inter, JetBrains_Mono } from 'next/font/google';
import './globals.css';
import { WalletContextProvider } from '@/components/WalletContextProvider';
import { Navbar } from '@/components/Navbar';

const inter = Inter({ subsets: ['latin'], variable: '--font-sans' });
const jetbrainsMono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-mono' });

export const metadata: Metadata = {
    title: 'Solana Token Forge & Command Center',
    description: 'Deploy SPL tokens and manage on-chain authorities in seconds.',
};

export default function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <html lang= "en" className = "dark" >
            <body
        className={ `${inter.variable} ${jetbrainsMono.variable} min-h-screen bg-[#09090b] text-zinc-100 antialiased selection:bg-emerald-500/30 selection:text-emerald-200` }
      >
        <WalletContextProvider>
        <div className="relative flex min-h-screen flex-col bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(16,185,129,0.12),rgba(255,255,255,0))]" >
            <Navbar />
            < main className = "flex-1" > { children } </main>
                </div>
                </WalletContextProvider>
                </body>
                </html>
  );
}
