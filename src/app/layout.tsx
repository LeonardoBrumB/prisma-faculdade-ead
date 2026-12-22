import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Instrument_Sans } from "next/font/google";
import "./globals.css";
import "lenis/dist/lenis.css";
import SmoothScroll from "@/components/SmoothScroll";
import TextFx from "@/components/TextFx";

const display = Bricolage_Grotesque({ variable: "--font-display", subsets: ["latin"], weight: ["600", "700", "800"] });
const sans = Instrument_Sans({ variable: "--font-sans", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Prisma | Faculdade de Design EAD",
  description: "Faculdade de design 100% online: aulas com professores de mercado, projetos reais e portfólio. Pré-matrícula aberta. Site de demonstração.",
};
export const viewport: Viewport = { themeColor: "#f4ebdd" };

const themeScript = `try{var t=localStorage.getItem('prisma-theme')||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');document.documentElement.dataset.theme=t}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${display.variable} ${sans.variable} antialiased`} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: themeScript }} /></head>
      <body><SmoothScroll />
        <TextFx variant="mask" />{children}</body>
    </html>
  );
}
