import type { Metadata, Viewport } from "next";
import { Inter_Tight } from "next/font/google";
import { themeBootScript } from "@/components/ui/theme";
import "./globals.css";

const interTight = Inter_Tight({
  subsets: ["latin"],
  weight: ["200", "300", "400", "500", "600", "700", "800"],
  variable: "--font-inter-tight",
});

export const metadata: Metadata = {
  title: "FlipOS",
  description:
    "Do anúncio à venda: achar, avaliar, comprar, reformar e vender imóveis.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={interTight.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBootScript }} />
      </head>
      <body>
        <div className="glow g1" aria-hidden />
        <div className="glow g2" aria-hidden />
        {children}
      </body>
    </html>
  );
}
