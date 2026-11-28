'use client'

import { useSyncExternalStore } from 'react'

/** Relógio partilhado (1 tick/segundo) — `null` no servidor para não haver mismatch. */
const listeners = new Set<() => void>()
let timer: ReturnType<typeof setInterval> | undefined
let now = 0

function subscribe(listener: () => void) {
  listeners.add(listener)
  if (!timer) {
    now = Date.now()
    timer = setInterval(() => {
      now = Date.now()
      listeners.forEach((l) => l())
    }, 1000)
  }
  return () => {
    listeners.delete(listener)
    if (listeners.size === 0 && timer) {
      clearInterval(timer)
      timer = undefined
    }
  }
}

export function useNow() {
  return useSyncExternalStore(
    subscribe,
    () => now || Date.now(),
    () => null,
  )
}

type Labels = {
  days: string[]
  hours: string[]
  minutes: string[]
  seconds: string[]
  today: string
}

/** `labels.days[0]` = singular, `[1]` = plural (texto já traduzido no servidor). */
export function Countdown({ target, labels }: { target: string; labels: Labels }) {
  const current = useNow()
  const end = new Date(target).getTime()
  if (current !== null && current >= end) {
    return <p className="font-heading text-4xl">{labels.today}</p>
  }
  const diff = current === null ? null : Math.max(0, end - current)
  const parts = [
    { key: 'days', value: diff === null ? null : Math.floor(diff / 86_400_000) },
    { key: 'hours', value: diff === null ? null : Math.floor(diff / 3_600_000) % 24 },
    { key: 'minutes', value: diff === null ? null : Math.floor(diff / 60_000) % 60 },
    { key: 'seconds', value: diff === null ? null : Math.floor(diff / 1000) % 60 },
  ] as const

  return (
    <div className="grid grid-cols-4 gap-3 sm:gap-6" role="timer" aria-live="off">
      {parts.map(({ key, value }) => (
        <div key={key} className="card flex flex-col items-center px-2 py-4">
          <span className="font-heading text-4xl tabular-nums sm:text-5xl">
            {value === null ? '–' : String(value).padStart(2, '0')}
          </span>
          <span className="mt-1 text-xs tracking-widest text-muted uppercase">
            {labels[key][value === 1 ? 0 : 1]}
          </span>
        </div>
      ))}
    </div>
  )
}
