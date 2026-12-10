import { useEffect, useState } from 'react'

export type Modo = 'dia' | 'noche'
const CLAVE = 'sgs.modo'

function inicial(): Modo {
  try {
    const guardado = localStorage.getItem(CLAVE)
    if (guardado === 'dia' || guardado === 'noche') return guardado
  } catch { /* sin almacenamiento */ }
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'noche' : 'dia'
}

/** Modo de la página pública: la primera vez sigue al dispositivo; luego recuerda la elección. */
export function useModo() {
  const [modo, setModo] = useState<Modo>(inicial)
  useEffect(() => {
    try { localStorage.setItem(CLAVE, modo) } catch { /* sin almacenamiento */ }
  }, [modo])
  return [modo, () => setModo((m) => (m === 'noche' ? 'dia' : 'noche'))] as const
}
