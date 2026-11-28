import { cn } from '@/lib/utils'

export function ServiceStatusRow({
  label,
  state,
  text,
}: {
  label: string
  state: 'checking' | 'ok' | 'error'
  text: string
}) {
  return (
    <p className="flex items-center gap-3 text-sm" data-testid="supabase-status" data-state={state}>
      <span
        aria-hidden
        className={cn(
          'size-2.5 rounded-full',
          state === 'ok' && 'bg-emerald-500',
          state === 'error' && 'bg-red-500',
          state === 'checking' && 'animate-pulse bg-muted-foreground',
        )}
      />
      <span className="font-medium">{label}:</span>
      <span>{text}</span>
    </p>
  )
}
