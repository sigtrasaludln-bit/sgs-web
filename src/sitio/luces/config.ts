/*
 * Basado en «Holiday Lights» de Liam Egan — https://codepen.io/shubniggurath/pen/RNVdjMq
 * (pen público de CodePen, licencia MIT). Mismos valores que el original; solo cambia el
 * degradado de fondo, de violeta atardecer a los azules de la portada en modo noche.
 *
 * Las posiciones van en unidades de pantalla: x e y de 0 a 1 (y hacia arriba) y z es la
 * profundidad, 0 lejos y 1 cerca. Los tamaños son fracciones del lado corto, salvo que se indique.
 */
export const CONFIG = {
  dpr: 2,
  speed: 1.03,
  parallax: 3, // cuánto se separan las capas al mover el puntero
  // Mover el puntero agita las partículas cercanas; se calman cuando se detiene.
  pointer: {
    strength: 2,
    radius: 0.28, // alturas de pantalla, a profundidad media
    push: 0.06, // alturas de pantalla por segundo, hacia afuera del puntero
    swirl: 0.05, // lo mismo, girando alrededor
    drag: 0.12, // parte de la velocidad del puntero que se transmite
    maxSpeed: 3, // alturas de pantalla por segundo; limita un movimiento brusco
  },
  palette: {
    // Degradado de fondo, de arriba hacia abajo: azules de la página en modo noche
    top: '#030f2e',
    mid: '#0a2560',
    bottom: '#1d5fb8',
    // Colores de las luces (como el original): cálidas abajo, rosadas más arriba, algunas frías
    warm: '#ffdca6',
    rose: '#eaae98',
    cool: '#8fa0d8',
    spark: '#fff0d2',
  },
  bokeh: {
    // Esferas desenfocadas: apagadas (0) porque en la portada se prefirieron solo las estrellas.
    // Con 512 vuelven a verse como en el pen original.
    count: 0,
    size: [0.022, 0.07] as [number, number], // radio, lejos..cerca
    scale: 0.8, // multiplica size
    focus: 0.44, // profundidad con los bordes más nítidos
    focusDrift: 0.5, // cuánto se aleja el foco de `focus` hacia cada lado
    focusDriftSpeed: 0.42, // radianes por segundo del más lento de sus dos senos
    soft: [0.05, 0.6] as [number, number], // suavidad del borde (fracción del radio), enfocado..desenfocado
    softness: 2.5, // multiplica soft, con tope en 1
    brightness: 0.56,
    texture: 0.39, // manchas de lente polvorienta dentro de los discos
    coolChance: 0.45, // parte de los discos que se vuelven azules arriba
    lifespan: [4, 24] as [number, number], // segundos
    rise: 0.02, // alturas de pantalla por segundo, en la profundidad más cercana
    wander: 0.031,
    spawnBias: 1.9, // >1 hace nacer más discos abajo
    pointerResponse: 0.7, // pesados: se mueven menos que los destellos
  },
  sparkles: {
    count: 256,
    size: [0.5, 2.0] as [number, number], // radio del núcleo en píxeles CSS
    brightness: 1,
    twinkle: 0.75,
    glintChance: 0.14, // parte con destello de estrella de cuatro puntas
    lifespan: [5, 14] as [number, number],
    rise: 0.016,
    wander: 0.068,
    spawnBias: 0.8, // <1 los acerca hacia arriba
    pointerResponse: 1.3,
  },
}

export type ConfigCapa = typeof CONFIG.bokeh | typeof CONFIG.sparkles
