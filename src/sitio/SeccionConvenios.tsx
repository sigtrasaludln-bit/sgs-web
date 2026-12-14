import LogoLoop from './convenios/LogoLoop'
import { CONVENIOS } from './convenios/datos'

/**
 * Franja «Confederaciones y convenios» entre la portada y Comunicados: bucle de logos (Logo Loop de React Bits).
 * De día: franja clara y logos en azul marino. De noche: franja azul noche y logos en blanco.
 * Al pasar el mouse, cada logo toma su color, se agranda y el bucle se detiene. Se puede arrastrar.
 */
export default function SeccionConvenios() {
  return (
    <section id="convenios" className="convenios scroll-mt-20" aria-labelledby="titulo-convenios">
      <p id="titulo-convenios" className="convenios-titulo">Confederaciones y convenios</p>
      <LogoLoop
        logos={CONVENIOS}
        speed={100}
        direction="left"
        layout="line"
        labels="inline"
        logoHeight={70}
        gap={56}
        hoverSpeed={0}
        fadeOut
        fadeOutWidth={0.5}
        scaleOnHover
        draggable
        intro
        ariaLabel="Confederaciones y convenios de SIGTRASALUD Lima Norte"
        className="convenios-bucle"
      />
    </section>
  )
}
