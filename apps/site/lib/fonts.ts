import { Inter, JetBrains_Mono, Space_Grotesk } from 'next/font/google';

const inter = Inter({ subsets: ['latin', 'latin-ext'], variable: '--font-inter' });
const grotesk = Space_Grotesk({ subsets: ['latin', 'latin-ext'], variable: '--font-space-grotesk', weight: ['500', '600', '700'] });
const mono = JetBrains_Mono({ subsets: ['latin', 'latin-ext'], variable: '--font-jetbrains-mono', weight: ['400', '500', '700'] });

export const fontVars = `${inter.variable} ${grotesk.variable} ${mono.variable}`;
