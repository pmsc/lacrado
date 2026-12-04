import type { Metadata } from 'next'
import Link from 'next/link'

import './globals.css'

export const metadata: Metadata = {
  title: '404 · RSVP Studio',
  robots: { index: false },
}

/** 404 para URLs que não correspondem a nenhuma rota (há várias root layouts). */
export default function GlobalNotFound() {
  return (
    <html lang="pt-PT" className="h-full antialiased">
      <body className="flex min-h-full items-center justify-center px-6 text-center">
        <main className="space-y-3">
          <h1 className="text-2xl font-semibold">Página não encontrada</h1>
          <p className="text-muted-foreground">
            O endereço que abriu não existe ou já não está disponível.
          </p>
          <p className="text-sm text-muted-foreground" lang="en">
            The address you opened does not exist or is no longer available.
          </p>
          <Link href="/" className="inline-block pt-2 text-sm underline underline-offset-4">
            Voltar ao início
          </Link>
        </main>
      </body>
    </html>
  )
}
