import { NextResponse } from 'next/server'

/** Página HTML mínima devolvida diretamente pelo proxy (404, 403), bilingue. */
export function htmlPage(status: number, title: string, body: string, links: string = '') {
  return new NextResponse(
    `<!doctype html><html lang="pt-PT"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${title} · RSVP Studio</title></head><body style="font-family:system-ui,sans-serif;display:grid;place-items:center;min-height:100vh;margin:0;color:#222"><main style="text-align:center;padding:2rem;max-width:32rem"><h1 style="font-weight:500">${title}</h1><p>${body}</p>${links}</main></body></html>`,
    {
      status,
      headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'private, no-store' },
    },
  )
}

export function notFoundPage() {
  return htmlPage(
    404,
    'Página não encontrada',
    'Este endereço não existe. · This address does not exist.',
  )
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)
}

export function forbiddenPage(signOutAction: string, next: string) {
  return htmlPage(
    403,
    'Sem acesso',
    'A sua conta não tem acesso a esta página. · Your account does not have access to this page.',
    `<form method="post" action="${escapeHtml(signOutAction)}"><input type="hidden" name="next" value="${escapeHtml(next)}"><button style="margin-top:1rem;padding:.6rem 1rem;border:1px solid #ccc;border-radius:.5rem;background:#fff;cursor:pointer">Entrar com outra conta · Use another account</button></form>`,
  )
}
