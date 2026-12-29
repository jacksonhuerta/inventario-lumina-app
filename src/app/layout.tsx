import type { Metadata, Viewport } from "next";
import "@fontsource-variable/playfair-display/wght.css";
import "@fontsource-variable/plus-jakarta-sans/wght.css";
import "./globals.css";
import { Shell } from "@/components/shell";
import { StoreProvider } from "@/components/store";

export const metadata: Metadata = {
  title: { default: "Lumina", template: "%s | Lumina" },
  description: "Luz y bienestar. Inventario y ventas.",
  robots: { index: false, follow: false },
  appleWebApp: { capable: true, title: "Lumina" },
};

export const viewport: Viewport = { themeColor: "#3D483E", viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-DO">
      <body>
        <StoreProvider><Shell>{children}</Shell></StoreProvider>
      </body>
    </html>
  );
}
