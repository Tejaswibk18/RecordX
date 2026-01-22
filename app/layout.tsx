import './globals.css'
import { Toaster } from 'sonner'

export const metadata = {
  title: 'RecordX - Screen Recording & Sharing',
  description: 'Browser-based screen recording, trimming, uploading, and sharing platform',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        {children}
        <Toaster position="top-center" richColors />
      </body>
    </html>
  )
}
