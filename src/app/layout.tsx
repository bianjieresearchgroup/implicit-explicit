import type { Metadata } from "next";
import { defaultSeo } from "@/src/data/seo.data";
import "./globals.css";

import { Layout } from "../components/layout/layout";
import { TextContextProvider } from "../context/text.context";

export const metadata: Metadata = {
  title: defaultSeo.title,
  description: defaultSeo.description,
  openGraph: {
    title: defaultSeo.title,
    description: defaultSeo.description,
    images: [defaultSeo.image],
    type: "website",
  },
  twitter: {
    title: defaultSeo.title,
    description: defaultSeo.description,
    images: [defaultSeo.image],
  },
  // manifest: '/site.webmanifest'
  // icons: {
  //   icon: [
  //     { url: '/favicon/favicon-16x16.png', sizes: '16x16', type: 'image/png' },
  //     { url: '/favicon/favicon-32x32.png', sizes: '32x32', type: 'image/png' },
  //     { url: '/favicon/favicon.ico' }
  //   ],
  //   shortcut: '/favicon/apple-icon.png',
  //   apple: '/favicon/apple-icon.png',
  //   other: [
  //     {
  //       rel: 'mask-icon',
  //       url: '/favicon/safari-pinned-tab.svg'
  //     }
  //   ]
  // }
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <TextContextProvider>
      <html lang="en">
        <body className={`antialiased`}>
          <Layout>
            {children}
            {/* <Scrollbar /> */}

            {/* <Background /> */}
          </Layout>
        </body>
      </html>
    </TextContextProvider>
  );
}
