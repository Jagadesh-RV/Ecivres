import type { Metadata } from "next";
import "./globals.css";
import { QueryProvider } from "../providers/query-provider";
import { AuthProvider } from "../providers/auth-provider";
import { ThemeProvider } from "../providers/theme-provider";
import { StagingBanner } from "../components/layout/StagingBanner";
import { ApiHealthIndicator } from "../components/layout/ApiHealthIndicator";
import { Navbar } from "../components/layout/Navbar";
import { Footer } from "../components/layout/Footer";
import { Toaster } from "@/components/ui/sonner";

export const metadata: Metadata = {
  title: "EcivreS — Porcelain & Ink Service Marketplace",
  description: "Minimal, multi-role on-demand and scheduled services platform.",
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/favicon.ico", sizes: "any" },
    ],
    shortcut: [{ url: "/favicon.svg", type: "image/svg+xml" }],
    apple: [
      { url: "/apple-icon.png", sizes: "180x180", type: "image/png" },
      { url: "/apple-icon.svg", type: "image/svg+xml" },
    ],
  },
};

const THEME_INIT_SCRIPT = `
(function() {
  try {
    var mode = localStorage.getItem('ecivres:appearance') || 'system';
    var sysDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    var resolved = mode === 'system' ? (sysDark ? 'dark' : 'light') : mode;
    var p = (window.location.pathname || '').toLowerCase();
    var role = 'brand';
    if (p.indexOf('/provider') === 0 || p.indexOf('/login/provider') === 0) role = 'provider';
    else if (p.indexOf('/customer') === 0 || p.indexOf('/login/customer') === 0) role = 'customer';
    else if (p.indexOf('/admin/disputes') === 0 || p.indexOf('/admin/dispatch') === 0 || p.indexOf('/admin/reviews') === 0) role = 'operations';
    else if (p.indexOf('/admin') === 0 || p.indexOf('/login/admin') === 0) role = 'admin';
    var root = document.documentElement;
    root.dataset.theme = resolved;
    root.dataset.role = role;
    root.style.colorScheme = resolved;
    if (resolved === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-screen bg-background text-foreground font-sans antialiased flex flex-col">
        <QueryProvider>
          <AuthProvider>
            <ThemeProvider>
              <StagingBanner />
              <Navbar />
              <main className="flex-1">{children}</main>
              <Footer />
              <ApiHealthIndicator />
              <Toaster position="top-right" richColors closeButton />
            </ThemeProvider>
          </AuthProvider>
        </QueryProvider>
      </body>
    </html>
  );
}
