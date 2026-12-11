/*
 * Shaders de «Holiday Lights» de Liam Egan — https://codepen.io/shubniggurath/pen/RNVdjMq
 * (pen público de CodePen, licencia MIT). Copiados sin cambios.
 */

// ===== Fondo: degradado de pantalla completa con una bruma que respira y un poco de grano =====
export const backgroundVertex = /* glsl */ `#version 300 es
in vec2 position;
in vec2 uv;
out vec2 v_uv;
void main() {
  v_uv = uv;
  gl_Position = vec4(position, 0., 1.);
}
`

export const backgroundFragment = /* glsl */ `#version 300 es
precision highp float;

in vec2 v_uv;

uniform vec2 u_resolution;
uniform float u_time;
uniform vec2 u_parallax;
uniform vec3 u_top;
uniform vec3 u_mid;
uniform vec3 u_bottom;
uniform vec3 u_warm;

out vec4 colour;

float hash(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * .1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

void main() {
  vec2 uv = v_uv;
  float aspect = u_resolution.x / u_resolution.y;
  float y = uv.y + sin(uv.x * 2.1 + u_time * .07) * .025 - u_parallax.y * .01;

  vec3 c = mix(u_bottom, u_mid, smoothstep(0., .55, y));
  c = mix(c, u_top, smoothstep(.4, 1., y));

  // A soft warm glow rising from below, drifting side to side.
  vec2 g = vec2((uv.x - .5 - sin(u_time * .05) * .15 - u_parallax.x * .01) * aspect, uv.y + .15);
  c += u_warm * exp(-dot(g, g) * 2.2) * .22;

  // Vignette
  vec2 v = (uv - .5) * vec2(aspect, 1.);
  c *= 1. - dot(v, v) * .18;

  c += (hash(gl_FragCoord.xy + fract(u_time * 13.) * 431.) - .5) / 128.;
  colour = vec4(c, 1.);
}
`

// ===== Partículas: un cuadrado instanciado por partícula =====
const header = /* glsl */ `#version 300 es
precision highp float;

in vec2 position;
in vec3 a_position;
in vec3 a_life;
in vec4 a_seed;

uniform vec2 u_resolution; // device pixels
uniform vec2 u_parallax;   // eased pointer, -1..1
uniform float u_parallaxAmount;
uniform float u_time;
uniform float u_brightness;

out vec2 v_uv;
out vec3 v_colour;

// In over the first quarter of a life, out over the last 40%.
float fade(vec3 life) {
  float t = clamp(life.x / life.y, 0., 1.);
  return smoothstep(0., .25, t) * (1. - smoothstep(.6, 1., t));
}

// Near particles slide further with the pointer than far ones.
vec2 centre(vec3 p) {
  return p.xy * 2. - 1. + u_parallax * (p.z - .4) * .07 * u_parallaxAmount;
}

vec4 corner(vec3 p, float radiusPx) {
  return vec4(centre(p) + position * radiusPx * 2. / u_resolution, 0., 1.);
}
`

export const bokehVertex = /* glsl */ `${header}
uniform vec2 u_size;   // radius, far..near, fraction of the short side
uniform float u_focus;
uniform vec2 u_soft;
uniform float u_coolChance;
uniform vec3 u_warm;
uniform vec3 u_rose;
uniform vec3 u_cool;

out float v_soft;
out float v_seed;

void main() {
  vec3 p = a_position;
  float height = clamp(p.y, 0., 1.);
  // 0 at the focal depth, 1 at whichever end is further from it.
  float blur = clamp(abs(p.z - u_focus) / max(u_focus, 1. - u_focus), 0., 1.);

  float radius = mix(u_size.x, u_size.y, p.z) * (.7 + .6 * a_seed.x);
  radius *= min(u_resolution.x, u_resolution.y) * (1. + blur * .3);
  v_soft = max(mix(u_soft.x, u_soft.y, blur * blur), 1.5 / radius);

  vec3 colour = mix(u_warm, u_rose, smoothstep(.1, .8, height));
  float cool = smoothstep(a_seed.y - .15, a_seed.y + .15, u_coolChance * smoothstep(.3, 1., height) * 1.3);
  colour = mix(colour, u_cool, cool * .8);

  // Brightest low down and in focus; a spread-out disc is dimmer.
  float light = mix(1., .38, smoothstep(0., .9, height));
  light *= mix(1., .45, blur) * (.55 + .45 * a_seed.z);
  v_colour = colour * light * fade(a_life) * u_brightness;

  v_uv = position;
  v_seed = a_seed.w;
  gl_Position = corner(p, radius);
}
`

export const bokehFragment = /* glsl */ `#version 300 es
precision highp float;

in vec2 v_uv;
in vec3 v_colour;
in float v_soft;
in float v_seed;

uniform float u_texture;

out vec4 colour;

float hash(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * .1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
             mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}

float disc(float d, float r) {
  return 1. - smoothstep(r - v_soft, r, d);
}

void main() {
  float d = length(v_uv);
  if (d > 1.) discard;

  // Each channel's edge sits at a slightly different radius: a faint
  // chromatic fringe, warm outside, cool in.
  vec3 body = vec3(disc(d, 1.), disc(d, .975), disc(d, .95));

  // A brighter rim and a slightly dimmer middle, like a real lens.
  float rim = smoothstep(.55 - v_soft * .5, 1. - v_soft * .6, d) * body.g;
  float inner = .78 + .22 * d * d;
  float dust = noise(v_uv * 5. + v_seed * 97.) * .6 + noise(v_uv * 13. - v_seed * 31.) * .4;
  float mottle = 1. - u_texture * dust * .5;

  vec3 c = v_colour * (body * inner * mottle + rim * .35 * (1. - v_soft));
  // Premultiplied; blended as a screen.
  colour = vec4(c, 1.);
}
`

export const sparkleVertex = /* glsl */ `${header}
uniform float u_dpr;
uniform vec2 u_size;  // core radius in CSS px
uniform float u_twinkle;
uniform float u_glintChance;
uniform vec3 u_spark;
uniform vec3 u_cool;

out float v_px;
out float v_core;
out float v_glint;
out float v_angle;

void main() {
  vec3 p = a_position;
  float height = clamp(p.y, 0., 1.);

  float core = mix(u_size.x, u_size.y, a_seed.z * a_seed.z) * mix(.6, 1.15, p.z) * u_dpr;
  float glint = step(1. - u_glintChance, a_seed.w);
  // The quad has to hold the halo, and the arms when it has them.
  float px = core * mix(5., 16., glint);

  float wave = .5 + .5 * sin(u_time * mix(.7, 2.4, a_seed.y) + a_seed.x * 43.);
  wave *= wave * wave;
  float twinkle = mix(1., .15 + wave * 1.6, u_twinkle);

  vec3 colour = mix(u_spark, u_cool, step(a_seed.y, .3) * smoothstep(.2, .9, height) * .7);
  v_colour = colour * twinkle * fade(a_life) * u_brightness;

  v_px = px;
  v_core = core / px;
  v_glint = glint * mix(.35, 1., wave);
  v_angle = a_seed.x * 6.2832 + u_time * (a_seed.y - .5) * .25;
  v_uv = position;
  gl_Position = corner(p, px);
}
`

export const sparkleFragment = /* glsl */ `#version 300 es
precision highp float;

in vec2 v_uv;
in vec3 v_colour;
in float v_px;
in float v_core;
in float v_glint;
in float v_angle;

out vec4 colour;

// A thin streak along x, in pixels: about a pixel wide, tapering to the end.
float arm(vec2 q, float len) {
  return exp(-q.y * 1.3) * exp(-q.x / len);
}

void main() {
  float d = length(v_uv);
  if (d > 1.) discard;

  float core = exp(-d * d / (v_core * v_core));
  float halo = exp(-d / (v_core * 2.5)) * .3;

  float c = cos(v_angle), s = sin(v_angle);
  vec2 u = mat2(c, s, -s, c) * v_uv;
  vec2 q = abs(u) * v_px;                                    // main cross
  vec2 r = abs(mat2(.7071, .7071, -.7071, .7071) * u) * v_px; // shorter diagonals
  float star = arm(q, v_px * .3) + arm(q.yx, v_px * .3)
             + .4 * (arm(r, v_px * .12) + arm(r.yx, v_px * .12));

  float e = core + halo + star * v_glint * .7;
  e *= 1. - smoothstep(.75, 1., d);
  colour = vec4(v_colour * e, 1.);
}
`

// ===== Simulación: cada partícula flota en un campo de flujo lento y sube; al morir renace en otro lugar =====
export const simulateVertex = /* glsl */ `#version 300 es
precision highp float;

in vec3 a_position; // x, y: 0..1 of the screen, y up. z: depth, 0 far, 1 near
in vec3 a_life;     // age, lifespan (seconds), generation
in vec4 a_seed;     // static, 0..1

out vec3 v_position;
out vec3 v_life;

uniform float u_time;
uniform float u_delta;
uniform float u_aspect;
uniform vec2 u_lifespan;
uniform float u_rise;
uniform float u_wander;
uniform float u_spawnBias;
uniform vec2 u_parallax;
uniform float u_parallaxAmount;
uniform vec2 u_pointer;          // 0..1 of the screen, y up
uniform vec2 u_pointerVelocity;  // screen units a second
uniform float u_pointerStrength; // eases to 0 once the pointer stops
uniform float u_pointerRadius;
uniform vec3 u_pointerForce;     // push, swirl, drag
uniform float u_pointerResponse;

// Dave Hoskins, "Hash without Sine"
vec4 hash44(vec4 p) {
  p = fract(p * vec4(.1031, .1030, .0973, .1099));
  p += dot(p, p.wzxy + 33.33);
  return fract((p.xxyz + p.yzzw) * p.zywx);
}

// Mostly x from y and y from x, so the field barely converges anywhere and
// particles don't bunch up.
vec2 flow(vec2 q, float t) {
  q *= 2.2;
  float x = sin(q.y * 1.3 + t * .11 + sin(q.x * .9 - t * .07) * 1.5)
          + .5 * sin(q.y * 2.7 - t * .17 + 1.3);
  float y = cos(q.x * 1.1 - t * .09 + cos(q.y * 1.4 + t * .05) * 1.5)
          + .5 * cos(q.x * 2.3 + t * .13 + 4.1);
  return vec2(x, y) * .5;
}

// Pushes out from and round the pointer, and carries particles along with
// it. Worked out in square units (x scaled by aspect) against where the
// particle is drawn, parallax included.
vec2 pointerForce(vec3 p) {
  vec2 seen = p.xy + u_parallax * (p.z - .4) * .035 * u_parallaxAmount;
  vec2 d = (seen - u_pointer) * vec2(u_aspect, 1.);
  float r = u_pointerRadius * mix(.7, 1.3, p.z);
  float falloff = exp(-dot(d, d) / (r * r));
  vec2 dir = d / max(length(d), 1e-4);
  vec2 f = dir * u_pointerForce.x + vec2(-dir.y, dir.x) * u_pointerForce.y;
  f += u_pointerVelocity * vec2(u_aspect, 1.) * u_pointerForce.z;
  return f * falloff * u_pointerStrength * u_pointerResponse;
}

void main() {
  vec3 p = a_position;
  vec3 life = a_life;
  life.x += u_delta;

  // Far particles move less, so the depth reads as parallax.
  float depth = mix(.35, 1., p.z);
  vec2 q = vec2(p.x * u_aspect, p.y) + a_seed.xy * .3;
  vec2 v = (flow(q, u_time) * u_wander + vec2(0., u_rise) + pointerForce(p)) * depth;
  v.x /= u_aspect; // screen units are stretched across x
  p.xy += v * u_delta;

  bool offscreen = any(lessThan(p.xy, vec2(-.3))) || any(greaterThan(p.xy, vec2(1.3)));
  if (life.x >= life.y || offscreen) {
    life.z += 1.;
    vec4 h = hash44(vec4(a_seed.xyz * 917.3, life.z * 1.618));
    p.x = h.x * 1.2 - .1;
    p.y = pow(h.y, u_spawnBias) * 1.3 - .15;
    p.z = h.z;
    life.x = 0.;
    life.y = mix(u_lifespan.x, u_lifespan.y, h.w);
  }

  v_position = p;
  v_life = life;
}
`

// Required by the program, but rasterisation is off so it never runs.
export const simulateFragment = /* glsl */ `#version 300 es
precision highp float;
out vec4 colour;
void main() { colour = vec4(0.); }
`
