import type { Metadata } from "next";
import "./globals.css";
import { QueryProvider } from "../providers/query-provider";
import { AuthProvider } from "../providers/auth-provider";
import { StagingBanner } from "../components/layout/StagingBanner";
import { ApiHealthIndicator } from "../components/layout/ApiHealthIndicator";
import { Navbar } from "../components/layout/Navbar";
import { Footer } from "../components/layout/Footer";
import { Toaster } from "@/components/ui/sonner";

export const metadata: Metadata = {
  title: "EcivreS - The Ultimate Marketplace",
  description: "Find the best services near you on EcivreS.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-background font-sans antialiased flex flex-col">
        <QueryProvider>
          <AuthProvider>
            <StagingBanner />
            <Navbar />
            <main className="flex-1">{children}</main>
            <Footer />
            <ApiHealthIndicator />
            <Toaster position="top-right" richColors closeButton />
          </AuthProvider>
        </QueryProvider>
      </body>
    </html>
  );
}
