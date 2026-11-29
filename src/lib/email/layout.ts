/**
 * Layout HTML dos emails (tabelas + estilos inline, para todos os clientes de email).
 * Função pura: tudo o que vem de convidados é escapado.
 */

export function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

export type EmailColors = {
  background: string
  surface: string
  text: string
  muted: string
  primary: string
  onPrimary: string
}

export const BRAND_EMAIL_COLORS: EmailColors = {
  background: '#F6F0E4',
  surface: '#FFFCF6',
  text: '#23201D',
  muted: '#6A6058',
  primary: '#8E1F2F',
  onPrimary: '#FFFFFF',
}

export type EmailContent = {
  lang: string
  /** Texto curto que aparece na lista de emails, antes de abrir. */
  preheader: string
  title: string
  paragraphs: string[]
  rows?: [label: string, value: string][]
  button?: { href: string; label: string }
  footer: string
  colors?: EmailColors
}

export function renderEmail(content: EmailContent) {
  const c = content.colors ?? BRAND_EMAIL_COLORS
  const p = (text: string) =>
    `<p style="margin:0 0 16px;font-size:16px;line-height:1.55;color:${c.text}">${escapeHtml(text).replace(/\n/g, '<br>')}</p>`
  const rows = content.rows?.length
    ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:8px 0 24px;border-collapse:collapse">${content.rows
        .map(
          ([label, value]) =>
            `<tr><td style="padding:8px 12px 8px 0;border-top:1px solid ${c.background};font-size:14px;color:${c.muted};vertical-align:top;width:40%">${escapeHtml(label)}</td><td style="padding:8px 0;border-top:1px solid ${c.background};font-size:15px;color:${c.text}">${escapeHtml(value).replace(/\n/g, '<br>')}</td></tr>`,
        )
        .join('')}</table>`
    : ''
  const button = content.button
    ? `<p style="margin:8px 0 24px"><a href="${escapeHtml(content.button.href)}" style="display:inline-block;padding:14px 26px;border-radius:999px;background:${c.primary};color:${c.onPrimary};font-weight:600;font-size:15px;text-decoration:none">${escapeHtml(content.button.label)}</a></p>`
    : ''

  const html = `<!doctype html><html lang="${escapeHtml(content.lang)}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${escapeHtml(content.title)}</title></head>
<body style="margin:0;padding:0;background:${c.background};font-family:-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif">
<span style="display:none;max-height:0;overflow:hidden">${escapeHtml(content.preheader)}</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${c.background};padding:32px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:${c.surface};border-radius:16px;padding:36px 32px">
<tr><td>
<h1 style="margin:0 0 20px;font-family:Georgia,'Times New Roman',serif;font-weight:500;font-size:30px;line-height:1.15;color:${c.text}">${escapeHtml(content.title)}</h1>
${content.paragraphs.map(p).join('')}${rows}${button}
<p style="margin:24px 0 0;font-size:13px;line-height:1.5;color:${c.muted}">${escapeHtml(content.footer)}</p>
</td></tr></table></td></tr></table></body></html>`

  const text = [
    content.title,
    '',
    ...content.paragraphs,
    ...(content.rows?.length ? ['', ...content.rows.map(([l, v]) => `${l}: ${v}`)] : []),
    ...(content.button ? ['', `${content.button.label}: ${content.button.href}`] : []),
    '',
    content.footer,
  ].join('\n')

  return { html, text }
}
