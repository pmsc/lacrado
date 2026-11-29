'use client'

import { useEffect } from 'react'

/**
 * Entrada suave das secções ao fazer scroll. Sem JavaScript, ou com
 * `prefers-reduced-motion`, tudo fica visível. O que já está no ecrã ao carregar
 * nunca é escondido (sem "piscar" e sem texto meio transparente).
 */
export function RevealOnScroll() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>('.invite')
    if (!root || root.dataset.entrance === 'none') return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    if (!('IntersectionObserver' in window)) return

    const items = [...root.querySelectorAll<HTMLElement>('.reveal')]
    const fold = window.innerHeight
    for (const el of items) {
      if (el.getBoundingClientRect().top < fold) el.classList.add('is-visible')
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue
          entry.target.classList.add('is-visible')
          observer.unobserve(entry.target)
        }
      },
      { rootMargin: '0px 0px -10% 0px' },
    )
    items.filter((el) => !el.classList.contains('is-visible')).forEach((el) => observer.observe(el))
    root.dataset.revealReady = ''
    return () => observer.disconnect()
  }, [])
  return null
}
