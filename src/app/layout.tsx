import type { Metadata } from "next";
import "./globals.css";
import "./refinements.css";
import "./erp.css";
import "./proof.css";
import "./editor.css";
import "./polish.css";
export const metadata: Metadata = {
  title: "The Press · Print workspace",
  description: "Your design studio and print operations, connected.",
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('press-appearance');document.documentElement.dataset.theme=t==='dark'||(!t&&matchMedia('(prefers-color-scheme: dark)').matches)?'dark':'light'}catch(e){}})()`,
          }}
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
