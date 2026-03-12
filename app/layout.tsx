import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Print3D Hub",
  description: "Plataforma de gestão para loja de impressão 3D",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body style={{ margin: 0, padding: 0, background: '#06060F' }}>
        {children}
      </body>
    </html>
  );
}
