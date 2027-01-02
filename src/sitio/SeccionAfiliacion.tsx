/*
 * Sección de afiliación de la portada.
 * Los pasos («Cómo afiliarte») están en PasosAfiliacion: lista grande con una tarjeta que sigue al cursor.
 */
import { useQuery } from '@tanstack/react-query'
import { type CSSProperties } from 'react'
import PasosAfiliacion from './PasosAfiliacion'
import { beneficiosPublicos, estadisticasPublicas } from './publico'
import TarjetasBeneficios from './beneficios/TarjetasBeneficios'
import VerificadorAfiliacion from './requisitos/VerificadorAfiliacion'
import { desdeApi, desdeContenido } from './beneficios/datos'

const d = (n: number) => ({ '--d': n }) as CSSProperties

export default function SeccionAfiliacion({ quieto }: { quieto: boolean }) {
  const estadisticas = useQuery({ queryKey: ['publico-estadisticas'], queryFn: estadisticasPublicas, retry: false })
  const total = estadisticas.data?.afiliadosActivos ?? 0
  // Tarjetas editadas en el panel; si la API no responde (o no hay ninguna visible), los textos de contenido.ts
  const beneficios = useQuery({ queryKey: ['publico-beneficios'], queryFn: beneficiosPublicos, retry: false })
  const tarjetas = beneficios.data?.length ? beneficios.data.map(desdeApi) : beneficios.isPending ? null : desdeContenido()

  return (
    <div id="afiliate" className="scroll-mt-20">
      {/* ¿Por qué afiliarme? (va justo después de Comunicados: menos espacio arriba) */}
      <section className="mx-auto max-w-6xl px-4 pt-10 md:pt-12">
        <p className="revela text-sm font-semibold uppercase tracking-wider text-marca-700 noche:text-[#7DB8F2]">Afíliate</p>
        <h2 className="revela titulo-seccion mt-1 text-3xl font-bold tracking-tight text-marca-900 noche:text-[#E6EEF8]" style={d(1)}>¿Por qué afiliarme?</h2>
        <p className="revela mt-3 text-slate-600 noche:text-[#A9BCD6]" style={d(2)}>Pasa el mouse (o toca) cada tarjeta para conocer cada beneficio.</p>
        <div className="revela mt-8" style={d(3)}>
          {tarjetas ? <TarjetasBeneficios key={tarjetas.map((t) => t.clave).join()} tarjetas={tarjetas} quieto={quieto} />
            : <div className="h-[540px] animate-pulse rounded-[22px] bg-marca-50 noche:bg-white/5" aria-hidden />}
        </div>
      </section>

      {/* Cómo afiliarte: pasos con tarjeta que sigue al cursor */}
      <PasosAfiliacion quieto={quieto} />

      {/* ¿Puedo afiliarme?: verificador con carnet + contador */}
      <section className="mx-auto max-w-6xl px-4 pb-16 -mt-6">
        <p className="text-sm font-semibold uppercase tracking-wider text-marca-700 noche:text-[#7DB8F2]">Requisitos</p>
        <h2 className="titulo-seccion mt-1 text-3xl font-bold tracking-tight text-marca-900 noche:text-[#E6EEF8]">¿Puedo afiliarme?</h2>
        <VerificadorAfiliacion total={total} quieto={quieto} />
      </section>
    </div>
  )
}
