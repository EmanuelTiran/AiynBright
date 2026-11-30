import * as THREE from "three";
import { BACKING_RADIUS, IRIS_SCALE, PUPIL_DEPTH, PUPIL_LIFT, PUPIL_RADIUS, PUPIL_SCALE, createFibers, createFilaments, createIrisGeometry, createIrisMaterial } from "./iris";
import { createCausticMaterial, createCoatingMaterial } from "./optics";
import { createOpticalFloor } from "./floor";

/** The hero owns its renderer, local stroma texture and animation loop. */
export function createOrbScene(host, { interactionElement, onReady, onError }) {
  const resources = new Set();
  const cleanups = [];
  const own = (resource) => { resources.add(resource); return resource; };
  let renderer, frame = 0, disposed = false, failed = false;
  const dispose = () => {
    if (disposed) return;
    disposed = true;
    cancelAnimationFrame(frame);
    cleanups.forEach((cleanup) => cleanup());
    resources.forEach((resource) => resource.dispose());
    renderer?.dispose();
    renderer?.forceContextLoss();
    renderer?.domElement.remove();
  };

  try {
    const compact = window.matchMedia("(max-width: 760px)");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
    const constrained = compact.matches || (navigator.hardwareConcurrency || 8) <= 4;
    renderer = new THREE.WebGLRenderer({ alpha: true, antialias: !constrained, powerPreference: "low-power" });
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.14;
    // The transmission image is only seen blurred, in the glass ring.
    renderer.transmissionResolutionScale = constrained ? .5 : .6;
    renderer.domElement.setAttribute("aria-hidden", "true");
    host.appendChild(renderer.domElement);
    // Soft photographic glow without a post-processing pass (none supports the
    // transparent canvas): each frame is copied at 1/5 size into a second canvas
    // that CSS thresholds, blurs and screens over the scene. Desktop only.
    const bloom = constrained ? null : document.createElement("canvas");
    const bloomContext = bloom?.getContext("2d") || null;
    if (bloom) {
      bloom.setAttribute("aria-hidden", "true");
      bloom.dataset.bloom = "";
      host.appendChild(bloom);
      cleanups.push(() => bloom.remove());
    }

    const scene = new THREE.Scene();
    const shellRadius = 1.66;
    const floorHeight = -1.88;
    const camera = new THREE.PerspectiveCamera(34, 1, .1, 30);
    const orb = new THREE.Group();
    scene.add(orb);
    const addMesh = (geometry, material, parent = orb) => {
      const mesh = new THREE.Mesh(own(geometry), own(material));
      parent.add(mesh);
      return mesh;
    };

    // A small procedural photographic studio becomes a prefiltered environment.
    // These softboxes are reflected by physical surfaces, never placed over the image.
    const studio = new THREE.Scene();
    studio.background = new THREE.Color("#080f1c");
    const softbox = (color, intensity, width, height, position) => {
      const material = own(new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(intensity), side: THREE.DoubleSide }));
      const shape = new THREE.Shape();
      const x = -width / 2, y = -height / 2, r = Math.min(width, height) * .42;
      shape.moveTo(x + r, y);
      shape.lineTo(x + width - r, y);
      shape.quadraticCurveTo(x + width, y, x + width, y + r);
      shape.lineTo(x + width, y + height - r);
      shape.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
      shape.lineTo(x + r, y + height);
      shape.quadraticCurveTo(x, y + height, x, y + height - r);
      shape.lineTo(x, y + r);
      shape.quadraticCurveTo(x, y, x + r, y);
      const panel = new THREE.Mesh(own(new THREE.ShapeGeometry(shape)), material);
      panel.position.set(...position);
      panel.lookAt(0, 0, 0);
      studio.add(panel);
    };
    // Leave dark gaps between the studio cards. The former all-around HDR wash
    // made the clear shoulder read as a solid white bezel.
    softbox("#e3f4ff", 6.2, 1.72, 2.9, [-4.5, 3.3, 2]);
    softbox("#ffcf87", 6.1, .84, 2.8, [4, .6, -.5]);
    softbox("#edf8ff", 3.8, 2.8, .22, [.3, 5, -2]);
    softbox("#68bbff", 2.4, .46, 2.4, [-4, -.6, .5]);
    softbox("#a1d9ff", 2.2, 1.6, .26, [-1.8, -4, 2]);
    softbox("#ffab56", 3.0, .9, .42, [2.5, -3, 1]);
    const pmrem = own(new THREE.PMREMGenerator(renderer));
    const environment = own(pmrem.fromScene(studio, .035, .1, 30));
    scene.environment = environment.texture;
    studio.traverse((object) => {
      if (object.geometry) { object.geometry.dispose(); resources.delete(object.geometry); }
      if (object.material) { object.material.dispose(); resources.delete(object.material); }
    });
    const key = new THREE.DirectionalLight(0xe1f4ff, 3.2);
    key.position.set(-3, 4, 5); scene.add(key);
    const fill = new THREE.DirectionalLight(0xffc783, 1.5);
    fill.position.set(4, 1, 3); scene.add(fill);
    const rimLight = new THREE.DirectionalLight(0x64c5ef, 3.2);
    rimLight.position.set(-3, -1, -2); scene.add(rimLight);
    scene.add(new THREE.HemisphereLight(0x96c8ef, 0x0a1025, .5));
    const warmRim = new THREE.DirectionalLight(0xffad56, 3.4);
    warmRim.position.set(4, -.3, -2); scene.add(warmRim);
    // These illuminate actual lower surfaces, so the same colors reach the mirror.
    const bounce = new THREE.PointLight(0x409dff, 5.5, 5, 2);
    bounce.position.set(-1.6, -1.35, 1.4); scene.add(bounce);
    const warmBounce = new THREE.PointLight(0xff822e, 4.5, 5, 2);
    warmBounce.position.set(1.65, -1.15, 1.2); scene.add(warmBounce);

    const segments = constrained ? 112 : 192;
    const uniforms = {
      time: { value: 0 }, focus: { value: 0 },
      dilation: { value: 0 }, atlas: { value: null },
    };
    const iris = new THREE.Group();
    orb.add(iris);
    const irisSurface = addMesh(createIrisGeometry(segments, constrained ? 24 : 40), createIrisMaterial(uniforms), iris);
    // Fiber layers only add light over the luminous iris. As opaque ribbons they
    // were darker than the glow beneath and, without MSAA, broke into dark dots.
    // Lit fibers also caught the key light as pale comb streaks.
    const fiberGain = constrained ? .45 : 1;
    const fiberMaterial = (gain) => new THREE.MeshBasicMaterial({
      color: new THREE.Color("#ffffff").multiplyScalar(gain * fiberGain),
      vertexColors: true, side: THREE.DoubleSide,
      transparent: true, opacity: .12, blending: THREE.AdditiveBlending, depthWrite: false,
    });
    const fibers = addMesh(createFibers(constrained ? 540 : 1240), fiberMaterial(.26), iris);
    addMesh(createFibers(constrained ? 350 : 760, false), fiberMaterial(.14), iris);
    addMesh(createFilaments(constrained ? 280 : 600), fiberMaterial(.22), iris);

    // The well follows the opening exactly; the smaller pupil can lead inside it.
    // Thus parallax exposes black interior, never the page behind the eye.
    const cavity = new THREE.Group();
    iris.add(cavity);
    const profile = [[0, -.27], [.16, -.23], [.31, -.10], [.40, .12], [.44, .34], [.452, .405]]
      .map(([r, z]) => new THREE.Vector2(r, z));
    const core = addMesh(new THREE.LatheGeometry(profile, constrained ? 80 : 128), new THREE.MeshPhysicalMaterial({
      color: "#010208", metalness: 0, roughness: .28, clearcoat: .3,
      envMapIntensity: .12, side: THREE.DoubleSide,
    }), cavity);
    core.rotation.x = Math.PI / 2;
    // Lathe's axial Y becomes positive Z.
    const pupil = new THREE.Group();
    orb.add(pupil);
    const pupilMaterial = new THREE.MeshPhysicalMaterial({
      color: "#030409", roughness: .23, metalness: 0, clearcoat: 0,
      envMapIntensity: .025, specularIntensity: .009,
    });
    // A glossy black ball: one crisp softbox catchlight high on the upper-left
    // shoulder with a soft bloom, a small second catchlight, and a rim that
    // mirrors the luminous iris. The studio's other speculars stay suppressed
    // so the ball reads deep black instead of jeweled.
    pupilMaterial.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vPupilDisc;")
        .replace("#include <begin_vertex>", `#include <begin_vertex>\nvPupilDisc = position.xy / ${PUPIL_RADIUS.toFixed(3)};`);
      shader.fragmentShader = shader.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec2 vPupilDisc;")
        .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
        vec3 pupilNormal = normalize(normal);
        float pupilFacing = max(dot(pupilNormal, normalize(vViewPosition)), 0.);
        vec2 pupilRadial = normalize(pupilNormal.xy + vec2(.0001));
        vec2 disk = pupilRadial * sqrt(max(0., 1. - pupilFacing * pupilFacing));
        vec2 lightOffset = (disk - vec2(-.50, .626)) / vec2(.122, .129);
        float lightDistance = dot(lightOffset, lightOffset);
        float pupilKey = 1. - smoothstep(.79, 1.05, lightDistance);
        float pupilBloom = exp(-lightDistance * .45);
        float pinDistance = length((disk - vec2(.10, .646)) / vec2(.055, .029));
        float pupilPin = 1. - smoothstep(.69, 1.05, pinDistance);
        float pupilRim = pow(1. - pupilFacing, 3.);
        totalEmissiveRadiance += vec3(4.0, 4.1, 4.2) * pupilKey + vec3(.16, .19, .24) * pupilBloom;
        totalEmissiveRadiance += vec3(.036, .038, .043) * exp(-lightDistance * .072);
        vec2 lip = disk - vec2(-.57, .719);
        vec2 lipAxes = vec2(dot(lip, vec2(.71, .71)) / .136, dot(lip, vec2(-.71, .71)) / .042);
        totalEmissiveRadiance += vec3(2.0, 1.94, 1.68) * exp(-dot(lipAxes, lipAxes));
        totalEmissiveRadiance += vec3(3.6, 2.8, 1.75) * pupilPin;
        // The recessed dark center follows the pupil, independently of the studio lights.
        float cup = length((vPupilDisc - vec2(.11, .045)) * vec2(1., .95));
        float wall = smoothstep(.63, .75, cup);
        float warm = smoothstep(-.62, .9, vPupilDisc.x - .56 * vPupilDisc.y);
        totalEmissiveRadiance += vec3(.003, .004, .007)
          + wall * mix(vec3(.008, .010, .016), vec3(.041, .022, .020), warm);
        vec2 crownDistance = vec2((length(disk - vec2(-.07, -.06)) - .916) / .012, (disk.x + .24) / .19);
        totalEmissiveRadiance += vec3(.20, .30, .44) * exp(-dot(crownDistance, crownDistance)) * smoothstep(.56, .80, disk.y);
        totalEmissiveRadiance += mix(vec3(.016, .028, .050), vec3(.12, .043, .014),
          smoothstep(-.4, .75, pupilRadial.x)) * (.07 + 1.4 * pupilRim);`);
    };
    pupilMaterial.customProgramCacheKey = () => "ayin-glossy-pupil-ball-v8";
    const blackLens = addMesh(new THREE.SphereGeometry(PUPIL_RADIUS, constrained ? 56 : 80, 40), pupilMaterial, pupil);
    blackLens.scale.z = PUPIL_DEPTH;
    // The ball sits proud of the iris, as in the reference: its silhouette is
    // the pupil edge (crisp), not where it cuts through the iris bowl. Clear of
    // the bowl at every bounded gaze pose (tested).
    blackLens.position.z = PUPIL_LIFT;

    // Closed opaque volume overscans every allowed iris pose. Unlike the former
    // open lathe, neither its sides nor the pupil opening can reveal background.
    const backing = addMesh(new THREE.SphereGeometry(BACKING_RADIUS, constrained ? 80 : 112, 48), new THREE.MeshPhysicalMaterial({
      color: "#02070d", metalness: 0, roughness: .62, clearcoat: 0,
      envMapIntensity: .08,
    }), iris);
    backing.scale.z = .46;
    backing.position.z = -.36;

    // One transmissive glass dome; the iris and fibers render beneath it.
    const glass = addMesh(
      new THREE.SphereGeometry(shellRadius, constrained ? 64 : 96, 48),
      createCoatingMaterial(uniforms),
    );
    glass.scale.z = 1.03;
    glass.renderOrder = 2;
    const floor = own(createOpticalFloor({ compact: constrained, height: floorHeight, hideDuringReflection: [glass] }));
    scene.add(floor.mesh);
    const ground = addMesh(new THREE.PlaneGeometry(6.6, 5.5), createCausticMaterial(), scene);
    ground.position.set(0, floorHeight + .007, 0);
    ground.rotation.x = -Math.PI / 2;
    ground.renderOrder = 4;

    let visible = false, last = 0, elapsed = 0, focusTarget = 0, focusValue = 0;
    let pointerX = 0, pointerY = 0, tracking = false;
    // Pitch faces the iris toward the elevated camera; neutral yaw stays at zero
    // so the glass, iris, well, and pupil share a true resting center.
    const neutralPitch = -.082;
    let rotationX = neutralPitch, rotationY = 0;
    let gazeX = 0, gazeY = 0;
    let width = 1, height = 1, framedDiameter = 1, qualityPenalty = 0, slowFrames = 0;
    const gazeOrigin = new THREE.Vector3();
    let ready = false, textureSettled = false;
    const listen = (target, name, handler, options) => {
      target.addEventListener(name, handler, options);
      cleanups.push(() => target.removeEventListener(name, handler, options));
    };
    const canRender = () => visible && textureSettled && !document.hidden && !disposed && !failed;
    const requestFrame = () => { if (!frame && canRender()) frame = requestAnimationFrame(render); };
    const fail = () => {
      failed = true;
      cancelAnimationFrame(frame); frame = 0;
      onError();
    };
    // Shader failures are otherwise logged by WebGL without throwing.
    renderer.debug.onShaderError = fail;
    const setSize = () => {
      const bounds = host.getBoundingClientRect();
      width = Math.max(1, bounds.width); height = Math.max(1, bounds.height);
      // The hero now spans the viewport: cap total pixels as well as device DPR.
      const pixelBudget = constrained ? 1000000 : 2200000;
      const pixelRatio = Math.min(window.devicePixelRatio || 1,
        (compact.matches || constrained ? 1.25 : 1.75) - qualityPenalty,
        Math.sqrt(pixelBudget / (width * height)));
      renderer.setPixelRatio(pixelRatio);
      renderer.setSize(width, height, false);
      if (bloom) {
        // Blurred at 1/5 size and scaled up: 25x fewer pixels for the CSS filter.
        bloom.width = Math.max(1, Math.round(width / 5));
        bloom.height = Math.max(1, Math.round(height / 5));
        bloom.style.width = `${width / 5}px`;
        bloom.style.height = `${height / 5}px`;
      }
      renderer.transmissionResolutionScale = compact.matches || constrained ? .5 : .6;
      camera.aspect = width / height;
      // Size from the silhouette, reserving the lower third for the physical floor.
      // This adapts to a tall reference frame and a wide desktop without cropping.
      framedDiameter = Math.min(width * .78, height * (compact.matches ? .70 : .614));
      const halfFov = THREE.MathUtils.degToRad(camera.fov * .5);
      const distance = shellRadius * Math.sqrt(1 + (height / framedDiameter / Math.tan(halfFov)) ** 2);
      camera.position.set(0, .68, distance);
      camera.lookAt(0, compact.matches ? -.63 : -.925, 0);
      camera.updateProjectionMatrix();
      // Publish the projected glass so the CSS backlight sits exactly behind it.
      camera.updateMatrixWorld();
      gazeOrigin.set(0, .025, 0).project(camera);
      host.style.setProperty("--orb-x", `${((gazeOrigin.x * .5 + .5) * 100).toFixed(2)}%`);
      host.style.setProperty("--orb-y", `${((.5 - gazeOrigin.y * .5) * 100).toFixed(2)}%`);
      host.style.setProperty("--orb-size", `${framedDiameter.toFixed(1)}px`);
      host.style.setProperty("--orb-bloom", `${(framedDiameter * .022 / 5).toFixed(2)}px`);
      floor.invalidate();
      requestFrame();
    };
    function render(now) {
      frame = 0;
      if (!canRender()) return;
      const budget = compact.matches || constrained ? 1000 / 30 : 1000 / 60;
      if (!reduced.matches && last && now - last < budget - 1) { requestFrame(); return; }
      const delta = last ? Math.min((now - last) / 1000, .08) : 1 / 60;
      last = now;
      if (!reduced.matches) elapsed += delta;
      const damping = 1 - Math.exp(-delta * 4);
      const gazeDamping = 1 - Math.exp(-delta * 6);
      focusValue = reduced.matches ? focusTarget : THREE.MathUtils.lerp(focusValue, focusTarget, damping);

      // Keep the optical shell relatively stable. The internal layers do most of the looking.
      const targetX = neutralPitch + pointerY * .008;
      const targetY = pointerX * .010;
      rotationX = reduced.matches ? neutralPitch : THREE.MathUtils.lerp(rotationX, targetX, damping);
      rotationY = reduced.matches ? 0 : THREE.MathUtils.lerp(rotationY, targetY, damping);

      // Stronger but still restrained internal gaze, with smooth damping.
      // Brief changes of fixation between longer holds, within the tracked gaze bounds.
      const fixation = Math.tanh(5 * Math.sin(elapsed * .71 + .25));
      const restX = .21 * fixation + .07 * Math.sin(elapsed * .38);
      const restY = .12 * Math.tanh(4 * Math.sin(elapsed * .52 - 1.2));
      gazeX = reduced.matches ? 0 : THREE.MathUtils.lerp(gazeX, tracking ? pointerX : restX, gazeDamping);
      gazeY = reduced.matches ? 0 : THREE.MathUtils.lerp(gazeY, tracking ? pointerY : restY, gazeDamping);
      const entrance = reduced.matches ? 1 : Math.min(1, elapsed / 2.2);
      const settle = 1 - Math.pow(1 - entrance, 3);
      orb.rotation.set(rotationX + (reduced.matches ? 0 : Math.sin(elapsed * .33) * .0044), rotationY + (1 - settle) * .055, 0);
      orb.position.y = reduced.matches ? .025 : .025 + Math.sin(elapsed * .65) * .018 - (1 - settle) * .08;
      orb.scale.setScalar(.96 + .04 * settle + focusValue * .006);

      // Internal gaze/parallax: the pupil leads, the iris follows, the outer glass barely moves.
      const irisShiftX = gazeX * .052;
      const irisShiftY = -gazeY * .039;
      // The lifted ball also swings with the pupil rotation (PUPIL_LIFT x angle),
      // so its shift is smaller for about the same lead over the iris.
      const pupilShiftX = gazeX * .085;
      const pupilShiftY = -gazeY * .062;

      iris.position.x = irisShiftX;
      iris.position.y = irisShiftY;
      iris.position.z = -.18;
      pupil.position.x = pupilShiftX;
      pupil.position.y = pupilShiftY;
      pupil.position.z = -.10;

      iris.rotation.x = -gazeY * .065;
      iris.rotation.y = gazeX * .080;
      pupil.rotation.x = -gazeY * .048;
      pupil.rotation.y = gazeX * .065;
      // The well shares the iris transform; pupil contraction cannot open a gap.
      // A living pupil: slow, slight hippus on top of the CTA focus response.
      const hippus = reduced.matches ? 0 : Math.sin(elapsed * .42) * .011 + Math.sin(elapsed * 1.07 + 1.3) * .004;
      uniforms.dilation.value = hippus - focusValue * .045;
      const pupilScale = PUPIL_SCALE * (1 + uniforms.dilation.value);
      pupil.scale.set(pupilScale, pupilScale, 1);
      const irisScale = IRIS_SCALE - focusValue * .014;
      iris.scale.set(irisScale, irisScale, 1);
      fibers.rotation.z = reduced.matches ? 0 : Math.sin(elapsed * .19) * .002;
      uniforms.time.value = elapsed;
      uniforms.focus.value = focusValue;
      if (reduced.matches) floor.invalidate();
      const start = performance.now();
      try { renderer.render(scene, camera); } catch { fail(); return; }
      // Same task as the draw, so the WebGL buffer is still readable.
      if (bloomContext) {
        bloomContext.clearRect(0, 0, bloom.width, bloom.height);
        bloomContext.drawImage(renderer.domElement, 0, 0, bloom.width, bloom.height);
      }
      if (failed) return;
      if (!ready) { ready = true; onReady(); }
      // Only reduce resolution after sustained slow actual draws, not idle time.
      if (performance.now() - start > 25) slowFrames++; else slowFrames = Math.max(0, slowFrames - 1);
      if (slowFrames > 25 && qualityPenalty < .5) { qualityPenalty += .25; slowFrames = 0; setSize(); }
      if (!reduced.matches) requestFrame();
    }
    const intersection = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) { last = 0; requestFrame(); } else { cancelAnimationFrame(frame); frame = 0; }
    });
    intersection.observe(host); cleanups.push(() => intersection.disconnect());
    const resize = new ResizeObserver(setSize);
    resize.observe(host); cleanups.push(() => resize.disconnect());
    listen(document, "visibilitychange", () => {
      if (document.hidden) { cancelAnimationFrame(frame); frame = 0; }
      else { last = 0; requestFrame(); }
    });
    listen(reduced, "change", () => { tracking = false; pointerX = 0; pointerY = 0; last = 0; requestFrame(); });
    listen(compact, "change", setSize);
    listen(interactionElement, "pointermove", (event) => {
      if (reduced.matches || !finePointer.matches || event.pointerType === "touch") return;
      tracking = true;
      // The lens sits above the canvas center now that the floor has more space.
      // Track its projected center, retaining the existing damped layer amplitudes.
      const bounds = host.getBoundingClientRect();
      gazeOrigin.setFromMatrixPosition(orb.matrixWorld).project(camera);
      const centerX = bounds.left + (gazeOrigin.x * .5 + .5) * bounds.width;
      const centerY = bounds.top + (.5 - gazeOrigin.y * .5) * bounds.height;
      pointerX = THREE.MathUtils.clamp((event.clientX - centerX) / (framedDiameter * .65), -1, 1);
      pointerY = THREE.MathUtils.clamp((event.clientY - centerY) / (framedDiameter * .65), -1, 1);
    }, { passive: true });
    listen(interactionElement, "pointerleave", () => { tracking = false; pointerX = 0; pointerY = 0; });
    listen(renderer.domElement, "webglcontextlost", (event) => { event.preventDefault(); fail(); });
    listen(renderer.domElement, "webglcontextrestored", () => { failed = false; ready = false; last = 0; floor.invalidate(); setSize(); requestFrame(); });
    setSize();
    const finishTexture = (loaded) => {
      if (disposed) return;
      if (loaded) {
        irisSurface.material.defines.AYIN_OPTICAL_ATLAS = 1;
        glass.material.defines.AYIN_OPTICAL_ATLAS = 1;
      }
      textureSettled = true;
      floor.invalidate();
      requestFrame();
    };
    const atlas = own(new THREE.TextureLoader().load("/images/iris-atlas.webp",
      () => finishTexture(true), undefined, () => finishTexture(false)));
    atlas.colorSpace = THREE.SRGBColorSpace;
    atlas.wrapS = THREE.RepeatWrapping;
    atlas.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
    uniforms.atlas.value = atlas;

    return { setFocus(value) { focusTarget = value ? 1 : 0; requestFrame(); }, dispose };
  } catch (error) {
    dispose();
    throw error;
  }
}
