import type { Metadata } from "next";
import { Geist_Mono, Plus_Jakarta_Sans } from "next/font/google";
import { ThemeProvider } from "@/components/theme/provider";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Kora CX — Customer operations, in flow",
    template: "%s — Kora CX",
  },
  description:
    "Bring voice AI, people, and workflows together to deliver thoughtful customer operations at scale.",
  icons: { icon: "/kora-mark.svg" },
  // The site ships its own dark theme. This tells the Dark Reader extension not to restyle it:
  // its injected data-darkreader-* attributes cause React hydration mismatches and distort brand colours.
  other: { "darkreader-lock": "lock" },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${plusJakarta.variable} ${geistMono.variable}`}
      suppressHydrationWarning
    >
      <body className="font-sans">
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          enableColorScheme
        >
          <TooltipProvider delayDuration={200}>
            {children}
            <Toaster position="bottom-right" visibleToasts={3} closeButton />
          </TooltipProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
