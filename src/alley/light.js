import { Vector3 } from 'three'
import { ROOMS } from './plan.js'

/** Lamps repeat with the street, so each pixel can work out which ones are near it. Shared by timber and floor. */
export const lamps = { glow: { value: ROOMS.map(r => new Vector3(...r.glow)) }, time: { value: 0 } }
export const FOG = 'vec3(.010, .007, .006)'
export const LIGHT = /* glsl */`
uniform vec3 glow[6]; uniform float time;
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 4; i++) { s += a * noise(p); p = p * 2.03 + 17.1; a *= .5; } return s; }
vec3 lamp(vec3 p, vec3 n, vec3 at, vec3 c, float size){ vec3 d = at - p; float r = dot(d, d); return c * max(0., dot(n, d) / sqrt(r) * .8 + .2) / (size + r); }
vec3 lit(vec3 p, vec3 n){
  vec3 sum = vec3(.012, .011, .014);
  float cell = floor(-p.z / 4. + .5);
  for (float j = -1.; j <= 1.; j++) {
    float k = cell + j, i = mod(k, 6.), s = mod(i, 2.) < .5 ? -1. : 1.;
    float flick = .94 + .06 * sin(time * (5. + i) + i * 9.);
    sum += lamp(p, n, vec3(s * 2.3, 1.7, -4. * k), glow[int(i)] * .95, 1.3);          // light spilling out of a room
    sum += lamp(p, n, vec3(-s * 1.93, 2.62, -4. * k), vec3(1., .20, .07) * .34 * flick, .12);  // red lantern on the post opposite
    sum += lamp(p, n, vec3(0., 3.45, -4. * k - 2.), vec3(1., .66, .34) * .40, .15);   // paper lantern overhead
  }
  return sum;
}
vec3 far(vec3 c, float d){ return mix(${FOG}, c, exp(-d * d * .0042)); }
`
