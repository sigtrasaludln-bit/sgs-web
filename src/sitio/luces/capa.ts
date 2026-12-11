/*
 * Una población de partículas de «Holiday Lights» de Liam Egan — https://codepen.io/shubniggurath/pen/RNVdjMq
 * (pen público de CodePen, licencia MIT). Se simula en la GPU con TransformFeedback y se dibuja
 * como cuadrados instanciados con mezcla tipo «pantalla».
 */
import { Geometry, GeometryAttribute, Mesh, Program, TransformFeedback, type Uniform, type WTCGLRenderingContext } from 'wtc-gl'
import { simulateFragment, simulateVertex } from './shaders'

// Dos triángulos, esquinas de -1 a 1: un cuadrado por partícula.
const QUAD = new Float32Array([-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1])

const between = ([a, b]: [number, number], t: number) => a + (b - a) * t

/** Estado inicial: igual que al renacer, pero a mitad de cada vida para que la capa no aparezca toda de golpe. */
function initialState(count: number, { lifespan, spawnBias }: { lifespan: [number, number]; spawnBias: number }) {
  const positions = new Float32Array(count * 3)
  const lives = new Float32Array(count * 3)
  const seeds = new Float32Array(count * 4)
  for (let i = 0; i < count; i++) {
    positions.set([Math.random() * 1.2 - 0.1, Math.random() ** spawnBias * 1.3 - 0.15, Math.random()], i * 3)
    const life = between(lifespan, Math.random())
    lives.set([Math.random() * life, life, 0], i * 3)
    seeds.set([Math.random(), Math.random(), Math.random(), Math.random()], i * 4)
  }
  return { positions, lives, seeds }
}

type Uniformes = Record<string, Uniform>

export function createLayer(gl: WTCGLRenderingContext, { count, spawn, simUniforms, uniforms, vertex, fragment }: {
  count: number
  spawn: { lifespan: [number, number]; spawnBias: number }
  simUniforms: Uniformes
  uniforms: Uniformes
  vertex: string
  fragment: string
}) {
  const { positions, lives, seeds } = initialState(count, spawn)

  const simulation = new TransformFeedback(gl, {
    program: new Program(gl, {
      vertex: simulateVertex,
      fragment: simulateFragment,
      uniforms: simUniforms,
      transformFeedbackVaryings: ['v_position', 'v_life'],
    }),
    attributes: {
      a_position: { data: positions, size: 3, varying: 'v_position' },
      a_life: { data: lives, size: 3, varying: 'v_life' },
    },
    staticAttributes: {
      a_seed: new GeometryAttribute({ data: seeds, size: 4 }),
    },
  })

  const program = new Program(gl, { vertex, fragment, uniforms, depthTest: false, depthWrite: false })
  // Pantalla: dst + src·(1 − dst). Las superposiciones brillan sin quemarse.
  program.setBlendFunc(gl.ONE, gl.ONE_MINUS_SRC_COLOR)

  const mesh = new Mesh(gl, {
    frustumCulled: false, // las posiciones viven en la GPU
    geometry: new Geometry(gl, {
      position: new GeometryAttribute({ data: QUAD, size: 2 }),
      a_position: simulation.attribute('a_position', { instanced: 1 }),
      a_life: simulation.attribute('a_life', { instanced: 1 }),
      a_seed: new GeometryAttribute({ data: seeds, size: 4, instanced: 1 }),
    }),
    program,
  })

  const remove = () => {
    simulation.remove()
    simulation.program.remove()
    mesh.geometry.remove()
    program.remove()
  }

  return { simulation, mesh, remove }
}
