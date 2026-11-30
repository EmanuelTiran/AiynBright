# AyinBright optical iris

`OpticalIrisOrb` is a decorative client enhancement. Its `focused` prop controls
the small optical focus response. An optional stable `interactionRef` lets a
surrounding hero provide pointer coordinates. Without one, the component tracks
its own bounds. The parent controls the canvas size and the scene frames the
eye and floor within those bounds.

The scene is imported only near the viewport. All geometry, iris coloration,
fiber relief, and studio reflections are generated locally. There are no image
textures, external models, environment downloads, or WebGL post-processing
passes.

- A curved annulus carries a procedural, self-luminous iris. Light threads
  radiate from the pupil: `fiberFamily` draws N threads around the circle, each
  with its own spacing, brightness, start and end radius, and a slow wander,
  as an anti-aliased one-pixel core inside a few-pixel glow. A finer family
  merges into haze before its threads crowd closer than ~2.5 px, and a faint
  noise midline adds lightning kinks. A hot corona hugs the pupil, the stroma
  stays deep but lit, sparkles twinkle (mostly in the lower half), and light
  slowly flows outward. Hues follow `BRAND_HUES` (narrow green, wide blue, gold
  to orange on the lit right); shadowed gold turns amber, magenta is damped.
- Two separately modeled fiber layers and shorter branching filaments provide
  relief and parallax. They blend additively, so they only add light; opaque
  ribbons broke into dark dots without MSAA. Their extents are tested against
  the enclosing lens.
- The iris assembly rests at `IRIS_SCALE` (0.98), spanning about .86 of the
  ball. A capped pupil well is attached to the iris opening; a closed opaque
  ellipsoid (`BACKING_RADIUS`) backs it and is tested to stay inside the glass.
- The pupil is a glossy black ball (`PUPIL_*`) floating just in front of the
  iris opening, so its silhouette is the crisp pupil edge. A crisp catchlight
  with a soft bloom, a second small catchlight and an iris-colored rim make it
  read as a sphere. It leads the iris during gaze and breathes slightly
  (hippus). A test checks, at every bounded gaze pose and pupil size, that it
  never pierces the iris bowl, always covers the opening, and stays inside the
  glass.
- One slightly elongated, transmissive glass ball uses IOR 1.46, thickness 0.72
  and low roughness. At the rim, the thickness refracts the mid iris (t ~ .72)
  into the glass, so outside the iris the ball shows its own refraction; that
  ring cross-fades in over the iris edge. Grazing reflectance is kept low
  (specular .18, no clearcoat), or the studio turns the rim milky. Highlights
  sit where the reference shows them on the ball: a bright window arc and glare
  on the upper-left rim with a thinner second arc, a crisp cream window spot, a
  large milky oval over the blue left, a smile inside the lower rim, thin top and
  warm right edges, and amber glints. Warm lobes stay below the tone-mapping
  shoulder so they read amber, not cream.
- The floor reflects the internal eye through Three.js's bundled `Reflector`.
  The glass is omitted from that capture so its broad highlight cannot become
  a grey mirrored sphere. Nine blurred samples widen with distance and a separate
  blue/amber caustic shader adds contact light.
  Reflection updates are limited to 12.5 fps desktop / 8 fps mobile, at 512 / 256
  pixels. Reduced-motion and resize renders explicitly refresh the reflection.
- Desktop bloom is composited by the browser, since WebGL bloom passes do not
  support the transparent canvas: after each draw (same task, so the buffer is
  still readable) the frame is copied at 1/5 size into a second canvas
  (`data-bloom`). CSS thresholds and blurs it at that size, scales it up and
  screens it over the scene.
- CSS also draws the loading/WebGL fallback and, once the scene is ready, a
  soft backlight behind the glass and a faint second bubble arc at its upper
  right. The scene publishes the projected glass center and diameter as
  `--orb-x`, `--orb-y` and `--orb-size`, and the bloom radius as `--orb-bloom`.

The renderer owns its resources and disposes them on unmount, including failed
initialization. Context loss restores the fallback; a restored context resumes
the scene. Offscreen and hidden tabs have no pending animation frame. Reduced
motion renders on demand (initialization, resize, visibility, and CTA state).
Pointer events are passive and touch gestures remain native page scrolling.

Mobile/low-core devices use fewer segments/fibers, DPR <= 1.25, 50%-resolution
transmission, no bloom and a 30 fps cap. Desktop DPR is capped at 1.75 and
transmission renders at 60% (it is only seen blurred, in the glass ring).
Sustained slow draws lower DPR by up to 0.5. No real-time shadows are used.

Validation: `node --test tests/optical-iris.test.mjs`, `npm run lint`,
`npm run build`, and the existing project test scripts. Browser review should
cover the full desktop composition, 760px breakpoint, narrow phones, CTA keyboard
focus, reduced motion, unavailable WebGL, context loss/restore, scrolling out of
view, and repeated client navigation away/back.
