import * as THREE from "three";

/** One clear transmissive dome, shaped by the scene's real studio environment. */
export function createCoatingMaterial(uniforms) {
  const material = new THREE.MeshPhysicalMaterial({
    color: "#ffffff",
    metalness: 0,
    roughness: .032,
    transmission: 1,
    // A thick ball: at the rim, refraction pulls the mid iris (t ~ .72) into the glass.
    thickness: .72,
    ior: 1.46,
    attenuationColor: new THREE.Color("#e8f8ff"),
    attenuationDistance: 20,
    // Low grazing reflectance: the studio reflection otherwise turns the rim milky.
    specularIntensity: .18,
    specularColor: new THREE.Color("#f4fbff"),
    clearcoat: 0,
    clearcoatRoughness: .032,
    envMapIntensity: .16,
    dispersion: 0,
    transparent: true,
    opacity: 1,
    depthWrite: false,
    side: THREE.FrontSide,
  });

  // Transmission provides the depth and refraction. These directional lobes
  // only reinforce the reference highlights where the alpha canvas would
  // otherwise make the silhouette disappear against the DOM background.
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uAtlas = uniforms.atlas;
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>
        uniform sampler2D uAtlas;
        float glassHighlightAlpha = 0.;
        float glassAngle(float x, float c) { return mod(x - c + 3.14159265, 6.2831853) - 3.14159265; }
        // A soft arc around the silhouette disk: radius r0 +- rw, angle t0 +- tw.
        float glassArc(float rho, float th, float r0, float rw, float t0, float tw) {
          vec2 distanceToArc = vec2((rho - r0) / rw, glassAngle(th, t0) / tw);
          return exp(-dot(distanceToArc, distanceToArc));
        }
        // Normalized distance inside an ellipse aligned with the local radius.
        float glassEllipse(vec2 p, float r0, float t0, float radialAxis, float tangentAxis) {
          vec2 u = vec2(cos(t0), sin(t0));
          vec2 d = p - u * r0;
          return length(vec2(dot(d, u) / radialAxis, dot(d, vec2(-u.y, u.x)) / tangentAxis));
        }`)
      .replace("#include <normal_fragment_maps>", /* glsl */ `#include <normal_fragment_maps>
        vec3 shellNormal = normalize(normal);
        float shellFacing = max(dot(shellNormal, normalize(vViewPosition)), 0.);
        float shellFresnel = 1. - shellFacing;
        // Position on the silhouette disk: rho is 1 at the outline and th runs
        // counter-clockwise from 3 o'clock, like the iris hues.
        float rho = sqrt(max(1. - shellFacing * shellFacing, 0.));
        vec2 radial = normalize(shellNormal.xy + vec2(.0001));
        float th = atan(radial.y, radial.x);
        vec2 disk = radial * rho;
        float fineEdge = pow(shellFresnel, 12.);

        // Each highlight sits where the reference shows it on the ball.
        // A bright window arc along the upper-left rim, with a broad glare inside it.
        float ulArc = glassArc(rho, th, .984, .007, 2.32, .60);
        float ulGlare = glassArc(rho, th, .932, .038, 2.36, .52);
        // A thinner second arc just inside: the edge reads as layered glass.
        float ulInner = glassArc(rho, th, .952, .006, 2.42, .45);
        // A crisp cream softbox reflection over the upper-left iris.
        float windowSpot = 1. - smoothstep(.78, 1., glassEllipse(disk, .655, 2.30, .033, .052));
        // A large milky oval over the blue left of the iris.
        vec2 windowUv = disk - vec2(-.695, .035);
        windowUv.x -= .29 * windowUv.y + .53 * windowUv.y * windowUv.y;
        float ovalE = length(windowUv / vec2(.135, .28));
        float leftOval = (1. - smoothstep(.94, 1., ovalE))
          * smoothstep(-.28, .32, disk.y);
        // The skylight follows an offset circular contour on the convex dome.
        float skylightRadius = length(disk - vec2(-.09, -.35));
        float skylight = smoothstep(1.055, 1.067, skylightRadius)
          * (1. - smoothstep(1.08, 1.29, skylightRadius))
          * exp(-pow(abs(glassAngle(th, .90)) / .51, 2.));
        // A second reflection of the overhead strip on the return face.
        float shoulder = smoothstep(.23, .68,
          glassArc(rho, th, .921 + .018 * sin(3. * th), .054, .77, .53))
          * (.26 + .74 * smoothstep(.85, .95, rho));
        // The light pools on the lower bevel, tapering to a fine line on the left.
        float smile = smoothstep(.24, .80,
          glassArc(rho, th, .938 + .012 * cos(2. * th), .025, -1.77, .47));
        float smileEdge = glassArc(rho, th, .990, .004, -1.69, .65);
        // Thin bright top edge and a warm right edge.
        float topArc = glassArc(rho, th, .991, .004, 1.45, .51);
        float warmArc = glassArc(rho, th, .984, .013, -.15, .55);
        // Hot amber glints on the right shoulder, each with a small glow.
        float glintA = max(dot(shellNormal, normalize(vec3(.83, -.14, .54))), 0.);
        float glintB = max(dot(shellNormal, normalize(vec3(.60, -.58, .55))), 0.);
        float glints = pow(glintA, 1400.) * 1.2 + pow(glintB, 1800.) + (pow(glintA, 120.) + pow(glintB, 160.)) * .30;

        totalEmissiveRadiance += vec3(4.6, 5.0, 5.3) * ulArc;
        totalEmissiveRadiance += vec3(2.7, 3.8, 4.6) * ulGlare + vec3(2.8, 3.0, 3.2) * ulInner;
        totalEmissiveRadiance += vec3(4.2, 4.0, 3.5) * windowSpot;
        totalEmissiveRadiance += vec3(.92, 2.15, 2.85) * leftOval;
        totalEmissiveRadiance += vec3(1.06, .97, .72) * skylight + vec3(4.1, 3.7, 3.05) * shoulder;
        totalEmissiveRadiance += vec3(2.9, 3.2, 3.8) * smile + vec3(.85, 1.0, 1.25) * smileEdge;
        totalEmissiveRadiance += vec3(2.6, 2.7, 2.8) * topArc;
        // Kept below the tone-mapping shoulder so it stays amber, not cream.
        totalEmissiveRadiance += vec3(3.2, 1.32, .48) * warmArc;
        totalEmissiveRadiance += vec3(7.2, 2.55, .27) * glints;
        totalEmissiveRadiance += mix(vec3(.24, .54, .76), vec3(1.0, .43, .10), smoothstep(-.25, .72, radial.x)) * fineEdge * .30;

        glassHighlightAlpha = clamp(
          ulArc * .90 + ulGlare * .75 + ulInner * .75 + windowSpot * .95 + leftOval * .76 + skylight * .56 + shoulder
          + smile * .85 + smileEdge * .76 + topArc * .80 + warmArc * .70 + glints * .90 + fineEdge * .30,
          0., .95
        );`)
      .replace("#include <opaque_fragment>", /* glsl */ `
        // Seen edge-on, a thick lens alternates bright bevels with dark reflected
        // studio bands. The separation is widest opposite the warm strip light.
        float bevel = smoothstep(.84, .97, rho);
        float darkBand = glassArc(rho, th, .972, .025, 2.85, 1.15)
          + glassArc(rho, th, .967, .027, -1.80, 1.05)
          + glassArc(rho, th, .956, .037, 1.40, .80)
          + glassArc(rho, th, .896, .083, 1.59, .34);
        vec3 throughLens = max(outgoingLight - totalEmissiveRadiance, vec3(0.));
        outgoingLight = throughLens * exp(-1.60 * bevel - 3.6 * darkBand)
          + totalEmissiveRadiance;
        #include <opaque_fragment>
        // The scene has an alpha background. Transmission has nothing to
        // refract beyond the iris, so suppress that dark sample at the edge.
        // The lit lobes remain on the actual dome and follow its curvature.
        float centralGlass = 1. - smoothstep(.35, .70, shellFresnel);
        // Outside the iris the ball shows its own refraction of the iris.
        // It cross-fades over the iris edge, so the iris continues into its refraction.
        float refractionRing = smoothstep(.77, .855, rho) * (.89 - .04 * bevel);
        gl_FragColor.a = clamp(max(max(glassHighlightAlpha, centralGlass * .022), refractionRing), 0., .97);`)
      .replace("#include <tonemapping_fragment>", /* glsl */ `
        #include <tonemapping_fragment>
        #ifdef AYIN_OPTICAL_ATLAS
          // Rows 168–255 contain the studio reflection at grazing angles. The
          // surface normal selects the reflection; the moving iris supplies the transmission.
          float edgeV = (168.5 + 87. * clamp((rho - .78) / .22, 0., 1.)) / 256.;
          vec2 tangent = vec2(-radial.y, radial.x) / 6.2831853;
          // Differentiate the direction, so the azimuth wrap has no mip seam.
          vec3 edgeLight = textureGrad(uAtlas, vec2(th / 6.2831853, edgeV),
            vec2(dot(tangent, dFdx(radial)), dFdx(edgeV)), vec2(dot(tangent, dFdy(radial)), dFdy(edgeV))).rgb;
          float grazing = smoothstep(.79, .91, rho);
          gl_FragColor.rgb = mix(gl_FragColor.rgb, edgeLight, .90 * grazing);
          gl_FragColor.a = mix(gl_FragColor.a, 1., .92 * grazing);
        #endif`);
  };
  material.customProgramCacheKey = () => "ayin-crystal-ball-shell-v37";
  return material;
}

/** Concentrated cool/warm contact light where the hovering glass approaches the floor. */
export function createCausticMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vec2 p = (vUv - .5) * 2.;
        float pool = exp(-p.x * p.x * 4.2 - p.y * p.y * 8.);
        float blue = exp(-pow(abs(p.x + .30) * 4.2, 2.));
        float amber = exp(-pow(abs(p.x - .34) * 5.1, 2.));
        float streak = pow(.5 + .5 * sin(p.x * 25. + p.y * 5.), 5.);
        vec3 spectral = vec3(.06, .34, .88) * blue + vec3(1.0, .39, .055) * amber;
        float contact = 1. - smoothstep(.30, 1.30, length(p / vec2(.19, .18)));
        float causticLine = exp(-pow(abs(p.y + .17 + .04 * sin(p.x * 9.)) / .061, 2.))
          * max(blue, amber);
        float grain = fract(sin(dot(floor(vUv * vec2(820., 410.)), vec2(13.87, 79.31))) * 21782.33);
        vec3 light = spectral * (.44 + streak * .04 + causticLine * 3.30) * (.74 + .50 * grain);
        light = mix(light, vec3(.018, .016, .030), contact * .94);
        gl_FragColor = vec4(light, min(.96, pool * (.53 + .36 * contact) + .54 * causticLine));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
}
