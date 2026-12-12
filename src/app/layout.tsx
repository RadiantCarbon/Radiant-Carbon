import type { Metadata } from 'next';
import { Inter, JetBrains_Mono } from 'next/font/google';
import './globals.css';
import { WalletContextProvider } from '@/components/WalletContextProvider';
import { Navbar } from '@/components/Navbar';

const inter = Inter({ subsets: ['latin'], variable: '--font-sans' });
const jetbrainsMono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-mono' });

export const metadata: Metadata = {
    title: 'Radiate Carbon // SPL Token Launchpad & Token Center',
    description: 'Deploy SPL tokens and command on-chain authorities on Solana.',
};

export default function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <html lang= "en" className = "dark" >
            <body
        className={ `${inter.variable} ${jetbrainsMono.variable} min-h-screen bg-[#05030a] text-zinc-100 antialiased selection:bg-purple-500/30 selection:text-purple-200` }
      >
        <WalletContextProvider>
        <div className="flex min-h-screen flex-col" >
            <Navbar />
            < main className = "flex-1" > { children } </main>
                < footer className = "border-t border-purple-950/50 bg-[#05030a]/90 py-6 text-center font-mono text-xs text-zinc-500" >
                    Radiate Carbon // NON-CUSTODIAL SPL TOKEN PROTOCOL • BUILT ON SOLANA
                    </footer>
                    </div>
                    </WalletContextProvider>
                    </body>
                    </html>
  );
}
