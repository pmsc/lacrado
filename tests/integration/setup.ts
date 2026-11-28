import { existsSync } from 'node:fs'

// Em local usa o .env.local (apontado para o Supabase local); no CI vem do ambiente.
if (existsSync('.env.local')) process.loadEnvFile('.env.local')
