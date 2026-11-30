import * as THREE from "three";

export const IRIS_INNER_RADIUS = .445;
export const IRIS_OUTER_RADIUS = 1.43;
// Resting scale of the iris assembly. As in the reference it spans about .86
// of the ball; the thick glass around it refracts the outer iris (optics.js).
export const IRIS_SCALE = .98;
// Closed dark volume behind the iris. Kept small enough to stay inside the
// glass at every bounded gaze pose (tested), even where the iris overhangs it.
export const BACKING_RADIUS = 1.38;
// The pupil: a glossy black ball (sphere of PUPIL_RADIUS, flattened to
// PUPIL_DEPTH in z) floating at PUPIL_LIFT inside its group, just in front of
// the iris opening. At PUPIL_SCALE it spans about two-fifths of the iris diameter.
export const PUPIL_RADIUS = .47;
export const PUPIL_SCALE = 1.215;
export const PUPIL_DEPTH = .85;
export const PUPIL_LIFT = .72;

// Hue at every 45 degrees, counter-clockwise from 3 o'clock: orange right,
// gold upper-right, lime crown, teal upper-left, azure left, blue and violet
// below, crimson lower-right. Green is a narrow band and blue a wide one.
export const BRAND_HUES = [.045, .072, .150, .47, .600, .640, .745, .945];

/** JS twin of the shader's brandHue, for the vertex-colored fiber layers. */
export function brandHue(angle) {
  const x = (((angle / (Math.PI * 2)) % 1) + 1) % 1 * 8;
  const i = Math.floor(x), f = x - i;
  const lo = BRAND_HUES[i], hi = i === 7 ? BRAND_HUES[0] + 1 : BRAND_HUES[i + 1];
  return (lo + (hi - lo) * f) % 1;
}

const hueKeys = BRAND_HUES.map((hue) => hue.toFixed(3));
export const spectralGLSL = /* glsl */ `
  float brandHue(float a) {
    float x = fract(a / 6.2831853) * 8.;
    float i = floor(x);
    float lo = i < .5 ? ${hueKeys[0]} : i < 1.5 ? ${hueKeys[1]} : i < 2.5 ? ${hueKeys[2]} : i < 3.5 ? ${hueKeys[3]}
      : i < 4.5 ? ${hueKeys[4]} : i < 5.5 ? ${hueKeys[5]} : i < 6.5 ? ${hueKeys[6]} : ${hueKeys[7]};
    float hi = i < .5 ? ${hueKeys[1]} : i < 1.5 ? ${hueKeys[2]} : i < 2.5 ? ${hueKeys[3]} : i < 3.5 ? ${hueKeys[4]}
      : i < 4.5 ? ${hueKeys[5]} : i < 5.5 ? ${hueKeys[6]} : i < 6.5 ? ${hueKeys[7]} : ${hueKeys[0]} + 1.;
    return fract(mix(lo, hi, fract(x)));
  }
  vec3 spectrum(float a) {
    float h = brandHue(a);
    vec3 c = clamp(abs(fract(h + vec3(0., .666667, .333333)) * 6. - 3.) - 1., 0., 1.);
    c = c * c * (3. - 2. * c);
    return mix(vec3(.015, .032, .06), c, .93);
  }
  float hash(float n) { return fract(sin(n * 127.1) * 43758.5453); }
  float noise2(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3. - 2. * f);
    float n = dot(i, vec2(127.1, 311.7));
    return mix(mix(hash(n), hash(n + 127.1), f.x),
               mix(hash(n + 311.7), hash(n + 438.8), f.x), f.y);
  }
  // Sine-free hash: stable at the large domains used for fine filaments.
  float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * .1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }
  float vnoise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * f * (f * (f * 6. - 15.) + 10.);
    return mix(mix(hash12(i), hash12(i + vec2(1., 0.)), f.x),
               mix(hash12(i + vec2(0., 1.)), hash12(i + 1.), f.x), f.y);
  }
  // A line along the n = .5 midline of a noise: a crisp core about a pixel
  // wide (fwidth keeps it anti-aliased) inside a glow a few pixels wide.
  vec2 filament(float n, float glowWidth) {
    float d = abs(n - .5);
    float fw = max(fwidth(n), 1e-4);
    return vec2(1. - smoothstep(fw * .25, fw * 1.0 + .0015, d), exp(-d / (fw * 2.2 + glowWidth)));
  }
`;

export function irisDepth(t) {
  return .42 + .38 * Math.sin(Math.PI * t) - .12 * t;
}

/** A bowl-shaped annulus, with the opening sunk below the middle of the iris. */
export function createIrisGeometry(segments, rings = 36) {
  const positions = [], uvs = [], indices = [];
  for (let j = 0; j <= rings; j++) {
    const t = j / rings, r = IRIS_INNER_RADIUS + (IRIS_OUTER_RADIUS - IRIS_INNER_RADIUS) * t;
    for (let i = 0; i <= segments; i++) {
      const a = i / segments * Math.PI * 2;
      // No relief where the bowl meets the pupil lens: 71 bumps there cut a toothed edge.
      const relief = .017 * (Math.sin(a * 71 + t * 9) + .4 * Math.sin(a * 113 - t * 18)) * Math.sin(Math.PI * t)
        * THREE.MathUtils.smoothstep(t, .14, .34);
      positions.push(r * Math.cos(a), r * Math.sin(a), irisDepth(t) + relief);
      uvs.push(i / segments, t);
      if (i < segments && j < rings) {
        const k = j * (segments + 1) + i;
        indices.push(k, k + 1, k + segments + 1, k + 1, k + segments + 2, k + segments + 1);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

export function createIrisMaterial(uniforms) {
  const material = new THREE.MeshPhysicalMaterial({
    // The glass dome carries the reflections; the iris itself is a light source.
    // Its own broad specular washed the warm hues to beige, so it stays faint.
    color: "#ffffff", metalness: 0, roughness: .55, specularIntensity: .18,
    clearcoat: 0, envMapIntensity: .10,
    // Keep the iris in the opaque prepass so the front glass refracts its
    // color and depth; the shader below supplies its internal light.
    transmission: 0,
    side: THREE.DoubleSide,
  });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uniforms.time;
    shader.uniforms.uFocus = uniforms.focus;
    shader.uniforms.uDilation = uniforms.dilation;
    shader.uniforms.uAtlas = uniforms.atlas;
    shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vIrisUv;")
      .replace("#include <uv_vertex>", "#include <uv_vertex>\nvIrisUv = uv;");
    shader.fragmentShader = shader.fragmentShader.replace("#include <common>", `#include <common>
      varying vec2 vIrisUv;
      uniform float uTime;
      uniform float uFocus;
      uniform float uDilation;
      uniform sampler2D uAtlas;
      ${spectralGLSL}
      // One family of N light threads around the iris. Each thread has its own
      // spacing jitter, brightness, start and end radius, and a slow wander in
      // angle (two 1D value-noise octaves along the radius). x is a crisp core
      // about a pixel wide, y a glow a few pixels wide. pxPerU converts the
      // thread coordinate to screen pixels, so the line stays anti-aliased.
      vec2 fiberFamily(float a, float r, float N, float wanderAmp, float seed, float pxPerU) {
        float u = a / 6.2831853 * N;
        float i0 = floor(u);
        vec2 acc = vec2(0.);
        for (int k = -1; k <= 1; k++) {
          float i = i0 + float(k);
          float id = mod(i, N);
          float h1 = hash12(vec2(id, seed) + .37);
          float h2 = fract(h1 * 13.17 + .31);
          float h3 = fract(h1 * 29.71 + .73);
          float wr = r * 2.4 + h2 * 9.;
          float wi = floor(wr), wf = fract(wr);
          wf = wf * wf * (3. - 2. * wf);
          float wander = mix(hash12(vec2(id, wi + seed * 3.)), hash12(vec2(id, wi + 1. + seed * 3.)), wf) - .5;
          float wr2 = r * 7.5 + h3 * 13.;
          float wi2 = floor(wr2), wf2 = fract(wr2);
          wf2 = wf2 * wf2 * (3. - 2. * wf2);
          wander += .35 * (mix(hash12(vec2(id + 101., wi2 + seed)), hash12(vec2(id + 101., wi2 + 1. + seed)), wf2) - .5);
          float center = i + .5 + (h1 - .5) * .6 + wander * wanderAmp;
          float dpx = abs(u - center) * pxPerU;
          float start = .10 + h2 * .16, stop = .52 + h3 * .48;
          float along = smoothstep(start, start + .06, r) * (1. - smoothstep(stop - .14, stop, r));
          float bright = (.30 + .70 * h1 * h1) * along;
          acc += bright * vec2(1. - smoothstep(.30, 1.05, dpx), exp(-dpx / 2.3));
        }
        return acc;
      }
    `).replace("#include <color_fragment>", /* glsl */ `
      #include <color_fragment>
      float a = vIrisUv.x * 6.2831853;
      float r = vIrisUv.y;
      float t = uTime;
      // Everything is sampled on circles in noise space, so the seam stays closed.
      vec2 dir = vec2(cos(a), sin(a));
      float irisRelief;
      #ifdef AYIN_OPTICAL_ATLAS
        // Light moves across the ridges while the pigmented tissue stays fixed to the bowl.
        // Rows 0–159 run from the pupil lip to the outside of the iris bowl.
        float tissueR = clamp(r - .59 * uDilation * (1. - smoothstep(.10, .84, r)), 0., 1.);
        vec3 tissue = texture2D(uAtlas, vec2(vIrisUv.x, (.5 + tissueR * 159.) / 256.)).rgb;
        float ridge = dot(tissue, vec3(.25, .55, .20));
        float cloud = vnoise(dir * 5. + vec2(3. * r, 1.7 * r));
        float flow = .5 + .5 * sin(14. * r - t * 1.1 + 7. * cloud);
        float scatter = .84 + .13 * flow * ridge + .08 * cloud;
        diffuseColor.rgb = tissue * .035;
        totalEmissiveRadiance += tissue * scatter * (1. + .08 * uFocus);
        irisRelief = .00065 * ridge;
      #else
      // Angle per screen pixel; unlike fwidth(a) it has no seam.
      float angPx = length(fwidth(dir));

      // Large, slowly drifting pools of light, and the wander of the hues.
      float cloud = vnoise(dir * 3.2 + vec2(r * 2.3 - t * .045, r * 1.7 + t * .03)) * .62
        + vnoise(dir * 7.5 + vec2(-r * 4.1, r * 3.3) + 7.) * .38;
      float mottling = vnoise(dir * 7. + r * 4.3);

      // Light threads radiating from the pupil, like the reference's fibers:
      // a main family, a finer one that merges into haze before its threads
      // crowd closer than ~2.5 px, and faint lightning kinks from a noise midline.
      float pxPerRad = 1. / max(angPx, 1e-5);
      vec2 fibersA = fiberFamily(a, r, 150., 1.0, 1., 6.2831853 / 150. * pxPerRad);
      float densB = smoothstep(2.2, 4.0, 6.2831853 / 330. * pxPerRad);
      vec2 fibersB = densB > .001 ? fiberFamily(a, r, 330., 1.4, 2., 6.2831853 / 330. * pxPerRad) * densB : vec2(0.);
      float warp = .030 * (vnoise(dir * 5. + vec2(r * 4.1, -r * 3.3) + 2.) - .5)
        + .016 * (vnoise(dir * 13. + vec2(-r * 9.7, r * 8.1) + 5.) - .5)
        + .007 * (vnoise(dir * 34. + vec2(r * 23., r * 19.) + 9.) - .5);
      vec2 fd = vec2(cos(a + warp), sin(a + warp));
      vec2 bolt = filament(vnoise(fd * (52. + r * 6.) + 1.3), .02)
        * smoothstep(.50, .78, vnoise(dir * 8. + r * 3.5 + 21.));
      float core = fibersA.x + fibersB.x * .55 + bolt.x * .45;
      float sheen = fibersA.y * .85 + fibersB.y * .45 + bolt.y * .30 + .06 * (1. - densB);

      // Radial light. The pupil ball hides r < ~.11; a hot corona hugs its
      // edge, the body stays lit and the outer edge only dims into the glass.
      float corona = exp(-pow((r - .14 - .015 * sin(a * 7.) - .010 * sin(a * 17.)) / .09, 2.));
      float inner = 1. - smoothstep(.12, .52, r);
      float body = 1. - smoothstep(.30, .97, r);
      float rim = smoothstep(.84, 1., r);
      // The reference is lit from the right: the warm half carries more light.
      float warmSide = smoothstep(-.35, .95, cos(a - .22));
      float warmBoost = .78 + .62 * warmSide;

      // The brand geography (brandHue); boundaries wander with the clouds.
      float hueAngle = a + .20 * (cloud - .5) + .06 * sin(r * 6. + a * 3.);
      vec3 spectral = spectrum(hueAngle);
      // Magenta is the brightest hue after tone mapping; the reference keeps it a
      // muted violet-crimson, so it is damped.
      float magentaZone = exp(-pow((brandHue(hueAngle) - .86) / .07, 2.));
      spectral *= 1. - .45 * magentaZone;
      spectral = mix(spectral, spectrum(a + .30), mottling * .12);
      // Shadowed gold turns amber, as real gold does, instead of olive.
      float goldZone = pow(max(cos(a - 1.0), 0.), 3.);
      vec3 deepSpectral = spectrum(hueAngle - .62 * goldZone);
      // Filament cores are a light tint of the local hue, never grey.
      vec3 coreTint = mix(spectral, vec3(1., .97, .92), .18);

      // Light travels outward along the filaments.
      float flow = .62 + .38 * sin(r * 13. - t * 1.05 + cloud * 5. + mottling * 4.);

      // Deep, saturated stroma: dark between the filaments, never black.
      vec3 stroma = deepSpectral * (.04 + .10 * cloud) * (.6 + .6 * inner) * (1. - rim * .3);
      diffuseColor.rgb = stroma * (1. + uFocus * .08);

      vec3 glow = deepSpectral * (.12 + .22 * cloud) * (.55 + .70 * inner + .30 * corona) * warmBoost * (1. - rim * .20);
      glow += mix(deepSpectral, spectral, .6) * sheen * (.24 + 1.20 * corona + .40 * body) * warmBoost * flow;
      // Cores get a gentler warm boost, or the gold threads bleach to white.
      glow += coreTint * core * (.35 + 1.70 * corona + .45 * body) * (.85 + .30 * warmSide) * (.55 + .45 * flow);
      // The corona haze is the brightest light in the eye.
      glow += spectral * corona * (.30 + .35 * cloud) * warmBoost;

      // Sparkles: jittered points in the iris plane, each with a slow twinkle
      // and a soft halo that still ends well inside its cell.
      vec2 plane = dir * (${IRIS_INNER_RADIUS.toFixed(3)} + ${(IRIS_OUTER_RADIUS - IRIS_INNER_RADIUS).toFixed(3)} * r);
      float sparkle = 0.;
      for (int layer = 0; layer < 2; layer++) {
        float size = layer == 0 ? .060 : .034;
        vec2 cell = floor(plane / size);
        vec2 local = plane / size - cell;
        float seed = hash12(cell + float(layer) * 17.31);
        vec2 jitter = vec2(hash12(cell + 3.7), hash12(cell + 9.1)) * .3 + .35;
        float d = length(local - jitter) * size;
        float lit = step(layer == 0 ? .91 : .955, seed);
        float twinkle = .25 + .75 * pow(.5 + .5 * sin(t * (.6 + seed * 1.7) + seed * 43.), 4.);
        float radius = layer == 0 ? .0048 : .0033;
        float halo = exp(-pow(d / (radius * (layer == 0 ? 3.2 : 2.6)), 2.)) * .22;
        sparkle += lit * twinkle * (exp(-pow(d / radius, 2.)) + halo);
      }
      // Most sparkles sit in the blue, violet and red lower half, as in the reference.
      float lowerHalf = smoothstep(.55, -.45, sin(a));
      sparkle *= smoothstep(.16, .28, r) * (1. - rim * .4) * (1. - .45 * goldZone) * (.30 + .70 * lowerHalf);
      glow += mix(spectral, vec3(1.), .55) * sparkle * 2.2;

      irisRelief = .00050 * cloud + .00030 * sheen;
      totalEmissiveRadiance += glow * (1. + uFocus * .10);
      #endif
    `).replace("#include <tonemapping_fragment>", `
      // The reference fibers already carry a photographic highlight roll-off.
      #ifndef AYIN_OPTICAL_ATLAS
        #include <tonemapping_fragment>
      #endif
    `).replace("#include <normal_fragment_maps>", /* glsl */ `
      #include <normal_fragment_maps>
      vec3 irisDx = dFdx(-vViewPosition), irisDy = dFdy(-vViewPosition);
      vec3 irisRx = cross(irisDy, normal), irisRy = cross(normal, irisDx);
      float irisDet = dot(irisDx, irisRx);
      normal = normalize(max(abs(irisDet), 1e-10) * normal - sign(irisDet) *
        (dFdx(irisRelief) * irisRx + dFdy(irisRelief) * irisRy));
    `);
  };
  material.customProgramCacheKey = () => "ayin-stroma-iris-v1";
  return material;
}

/** Hundreds of individually lifted ribbons, merged into one draw call per layer. */
export function createFibers(count, front = true) {
  const positions = [], colors = [], indices = [];
  const color = new THREE.Color();
  const steps = 22;
  let seed = front ? 719 : 283;
  const random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  for (let i = 0; i < count; i++) {
    const angle = (i + random() * .7) / count * Math.PI * 2;
    const start = .015 + random() * .23, end = .67 + random() * .32;
    const phase = random() * 6.28, width = .00013 + random() * .00064;
    const intensity = .35 + random() * .85;
    for (let j = 0; j <= steps; j++) {
      const s = j / steps, t = start + (end - start) * s;
      const radius = IRIS_INNER_RADIUS + (IRIS_OUTER_RADIUS - IRIS_INNER_RADIUS) * t;
      const a = angle + (.020 * Math.sin(t * 15 + phase) + .006 * Math.sin(t * 42 + phase)) * Math.sin(s * Math.PI);
      const z = irisDepth(t) + (front ? .055 + .11 * Math.sin(s * Math.PI) : .029);
      color.setHSL((brandHue(a) + .012 * Math.sin(t * 9 + phase) + 1) % 1,
        .68 + .20 * Math.sin(phase) ** 2, .44 + .10 * Math.sin(t * 11 + phase) ** 2);
      // Inner ends rise slightly ahead of the iris at the pupil lip; keep them dark there.
      const lip = THREE.MathUtils.smoothstep(t, .11, .17);
      color.multiplyScalar(intensity * (.32 + .68 * Math.sin(s * Math.PI)) * (.7 + .3 * Math.sin(a)) * lip);
      for (const sign of [-1, 1]) {
        const side = a + sign * width * Math.sin(Math.PI * s);
        positions.push(radius * Math.cos(side), radius * Math.sin(side), z);
        colors.push(color.r, color.g, color.b);
      }
      if (j < steps) {
        const k = (i * (steps + 1) + j) * 2;
        indices.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

/** Short branching filaments break up the long radial bundles at a third depth. */
export function createFilaments(count) {
  const positions = [], colors = [], indices = [];
  const color = new THREE.Color();
  let seed = 4281;
  const random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const steps = 12;
  for (let i = 0; i < count; i++) {
    const a0 = random() * Math.PI * 2, start = .1 + random() * .62;
    const length = .08 + random() * .18, direction = random() > .5 ? 1 : -1;
    const phase = random() * Math.PI * 2;
    color.setHSL(brandHue(a0), .66, .62);
    color.multiplyScalar(.42 + .32 * random());
    for (let j = 0; j <= steps; j++) {
      const s = j / steps, t = start + length * s, r = IRIS_INNER_RADIUS + (IRIS_OUTER_RADIUS - IRIS_INNER_RADIUS) * t;
      const a = a0 + direction * .065 * Math.sin(s * 1.8) + .009 * Math.sin(s * 13 + phase);
      const z = irisDepth(t) + .09 + .075 * Math.sin(Math.PI * s);
      const width = .00027 * Math.sin(Math.PI * s);
      const lip = THREE.MathUtils.smoothstep(t, .11, .17);
      for (const sign of [-1, 1]) {
        positions.push(r * Math.cos(a + sign * width), r * Math.sin(a + sign * width), z);
        colors.push(color.r * lip, color.g * lip, color.b * lip);
      }
      if (j < steps) {
        const k = (i * (steps + 1) + j) * 2;
        indices.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  return geometry;
}
