/** Interruptor de modo día / noche (sol y luna). */
export default function InterruptorModo({ modo, alCambiar }: { modo: 'dia' | 'noche'; alCambiar: () => void }) {
  const noche = modo === 'noche'
  return (
    <button type="button" role="switch" aria-checked={noche} onClick={alCambiar}
      aria-label="Modo noche" title={noche ? 'Cambiar a modo día' : 'Cambiar a modo noche'}
      className="interruptor-modo">
      <span className="bola">
        <svg className="sol" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden>
          <circle cx="12" cy="12" r="4.5" fill="currentColor" />
          <path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
        </svg>
        <svg className="luna" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
          <path d="M20.5 14.6A8.5 8.5 0 0 1 9.4 3.5a8.5 8.5 0 1 0 11.1 11.1Z" />
        </svg>
      </span>
    </button>
  )
}
