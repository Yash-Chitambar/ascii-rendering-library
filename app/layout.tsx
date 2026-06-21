import type { Metadata } from "next"
import "./globals.css"

export const metadata: Metadata = {
  title: "ASCII Effect Demo",
  description: "Next.js demo for a Three.js ASCII post-processing effect.",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
