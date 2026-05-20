import type { Metadata } from "next";
import { Web3Provider } from "@/contexts/Web3Context";
import { Header } from "@/components/Header";
import "./globals.css";

export const metadata: Metadata = {
  title: "TFM4 - Academic Certification",
  description: "Digital Academic Certification on Blockchain",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="font-ferrari bg-ferrari-black min-h-screen">
        <Web3Provider>
          <Header />
          <main className="max-w-[1920px] mx-auto w-full">{children}</main>
        </Web3Provider>
      </body>
    </html>
  );
}
