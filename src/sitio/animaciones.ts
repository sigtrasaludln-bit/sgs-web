import { useEffect, type RefObject } from 'react'

export const limitar = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x))
/** Avance de p entre a y b, de 0 a 1. */
export const tramo = (p: number, a: number, b: number) => limitar((p - a) / (b - a))
export const suave = (x: number) => x * x * (3 - 2 * x)

/** Progreso (0–1) del scroll a través de un bloque más alto que la pantalla. */
export function progresoDe(el: HTMLElement) {
  const r = el.getBoundingClientRect()
  return limitar(-r.top / Math.max(1, el.offsetHeight - window.innerHeight))
}

/** Llama a fn en cada scroll o cambio de tamaño, una vez por cuadro. */
export function useAlDesplazar(fn: () => void, activo: boolean) {
  useEffect(() => {
    if (!activo) return
    let pendiente = 0
    const programar = () => {
      if (!pendiente) pendiente = requestAnimationFrame(() => { pendiente = 0; fn() })
    }
    fn()
    addEventListener('scroll', programar, { passive: true })
    addEventListener('resize', programar)
    return () => {
      removeEventListener('scroll', programar)
      removeEventListener('resize', programar)
      cancelAnimationFrame(pendiente)
    }
  }, [fn, activo])
}

/** Marca con la clase "visto" cada .revela dentro de raiz cuando entra en pantalla. */
export function useRevelar(raiz: RefObject<HTMLElement | null>, clave: unknown) {
  useEffect(() => {
    const r = raiz.current
    if (!r) return
    const pendientes = r.querySelectorAll('.revela:not(.visto)')
    const obs = new IntersectionObserver(
      (es) => es.forEach((e) => {
        if (e.isIntersecting) {
          const el = e.target as HTMLElement
          el.classList.add('visto')
          // Terminada la aparición, sin retraso (para que el hover responda al instante)
          el.addEventListener('transitionend', () => { el.style.transitionDelay = '0s' }, { once: true })
          obs.unobserve(el)
        }
      }),
      { threshold: 0.12 },
    )
    pendientes.forEach((el) => obs.observe(el))
    return () => obs.disconnect()
  }, [raiz, clave])
}
