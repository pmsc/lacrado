'use server'

import { cookies, headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { z } from 'zod'

import { originFromHeaders } from '@/lib/request-origin'
import { createClient } from '@/lib/supabase/server'

import { AUTH_NEXT_COOKIE, safeNext } from './paths'

export type LoginState = {
  step: 'email' | 'code'
  email: string
  next: string
  error?: 'invalid_email' | 'rate_limited' | 'invalid_code' | 'unknown'
}

const emailSchema = z.email()
// 6 dígitos por defeito; aceita até 10 (o Supabase permite configurar o tamanho do código).
const codeSchema = z.string().regex(/^\d{6,10}$/)

/** Origem do pedido atual (o login funciona em qualquer host: domínio, subdomínio, preview). */
async function requestOrigin() {
  return originFromHeaders(await headers())
}

/**
 * Passo 1: envia o email com o código de 6 dígitos e o link mágico.
 * Não cria contas (os clientes são convidados pelo owner) e não revela se o
 * email existe: a resposta é sempre "verifique o seu email".
 */
export async function requestLoginCode(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const next = safeNext(formData.get('next'))
  const email = String(formData.get('email') ?? '')
    .trim()
    .toLowerCase()
  if (!emailSchema.safeParse(email).success) {
    return { step: 'email', email, next, error: 'invalid_email' }
  }

  const origin = await requestOrigin()
  const supabase = await createClient()
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { shouldCreateUser: false, emailRedirectTo: `${origin}/auth/confirm` },
  })

  if (error?.status === 429) return { step: 'email', email, next, error: 'rate_limited' }

  // Destino depois do clique no link (o código, pelo contrário, é verificado aqui).
  ;(await cookies()).set(AUTH_NEXT_COOKIE, next, {
    httpOnly: true,
    sameSite: 'lax',
    secure: origin.startsWith('https://'),
    path: '/',
    maxAge: 60 * 60,
  })

  return { step: 'code', email, next }
}

/** Passo 2: valida o código de 6 dígitos e entra. */
export async function verifyLoginCode(prev: LoginState, formData: FormData): Promise<LoginState> {
  const next = safeNext(formData.get('next'), prev.next)
  const email = String(formData.get('email') ?? prev.email)
    .trim()
    .toLowerCase()
  const token = String(formData.get('token') ?? '').replace(/\s/g, '')
  if (!emailSchema.safeParse(email).success)
    return { step: 'email', email, next, error: 'invalid_email' }
  if (!codeSchema.safeParse(token).success)
    return { step: 'code', email, next, error: 'invalid_code' }

  const supabase = await createClient()
  const { error } = await supabase.auth.verifyOtp({ email, token, type: 'email' })
  if (error) {
    return {
      step: 'code',
      email,
      next,
      error: error.status === 429 ? 'rate_limited' : 'invalid_code',
    }
  }

  ;(await cookies()).delete(AUTH_NEXT_COOKIE)
  redirect(next)
}
