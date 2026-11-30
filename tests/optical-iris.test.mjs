import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { BACKING_RADIUS, createFibers, createFilaments, createIrisGeometry, irisDepth, IRIS_INNER_RADIUS, IRIS_OUTER_RADIUS, IRIS_SCALE,
  PUPIL_DEPTH, PUPIL_LIFT, PUPIL_RADIUS, PUPIL_SCALE } from "../components/OpticalIrisOrb/iris.js";

test("the iris has an open pupil, curved depth, and a closed angular seam at both quality levels", () => {
  for (const [segments, rings] of [[112, 24], [192, 40]]) {
    const geometry = createIrisGeometry(segments, rings);
    const positions = geometry.getAttribute("position");
    let minZ = Infinity, maxZ = -Infinity;
    for (let i = 0; i < positions.count; i++) {
      const x = positions.getX(i), y = positions.getY(i), z = positions.getZ(i);
      assert.ok(Number.isFinite(x + y + z));
      assert.ok(Math.hypot(x, y) >= IRIS_INNER_RADIUS - .0001, "no iris surface should cover the pupil");
      minZ = Math.min(minZ, z); maxZ = Math.max(maxZ, z);
    }
    assert.ok(maxZ - minZ > .27, "iris is a curved physical surface, not a disk");
    for (let j = 0; j <= rings; j++) {
      const first = j * (segments + 1), last = first + segments;
      for (let axis = 0; axis < 3; axis++) {
        assert.ok(Math.abs(positions.array[first * 3 + axis] - positions.array[last * 3 + axis]) < .00001);
      }
    }
    assert.equal(geometry.index.count, segments * rings * 6);
    geometry.dispose();
  }
});

test("iris layers remain inside the glass at rest and at the bounded gaze positions", () => {
  // Match the scene's desktop geometry and its internal gaze transforms. The
  // whole orb's drift does not change clearance because the shell shares it.
  // The closed backing volume (scene.js: scale.z .46, z -.36) shares the iris transform.
  const backing = new THREE.SphereGeometry(BACKING_RADIUS, 112, 48);
  backing.scale(1, 1, .46).translate(0, 0, -.36);
  const layers = [createIrisGeometry(192, 40), createFibers(1240), createFibers(760, false), createFilaments(600), backing];
  const point = new THREE.Vector3();
  const rotation = new THREE.Euler();
  const gazes = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1]];
  for (const geometry of layers) {
    const positions = geometry.getAttribute("position");
    for (const [gazeX, gazeY] of gazes) {
      rotation.set(-gazeY * .065, gazeX * .080, 0);
      for (let i = 0; i < positions.count; i++) {
        point.set(positions.getX(i) * IRIS_SCALE, positions.getY(i) * IRIS_SCALE, positions.getZ(i));
        point.applyEuler(rotation);
        point.x += gazeX * .052;
        point.y -= gazeY * .039;
        point.z -= .18;
        const shellDistance = (point.x / 1.66) ** 2 + (point.y / 1.66) ** 2 + (point.z / (1.66 * 1.03)) ** 2;
        assert.ok(shellDistance < 1, "an internal layer must not intersect the curved glass");
      }
    }
    geometry.dispose();
  }
});

test("the fiber layer is deterministic, lifted off the iris and cheaper at mobile quality", () => {
  const mobile = createFibers(540), desktop = createFibers(1240), repeat = createFibers(540);
  assert.deepEqual(mobile.attributes.position.array, repeat.attributes.position.array);
  assert.ok(desktop.attributes.position.count > mobile.attributes.position.count * 2);
  const positions = mobile.attributes.position;
  for (let i = 0; i < positions.count; i++) {
    const r = Math.hypot(positions.getX(i), positions.getY(i));
    const t = (r - IRIS_INNER_RADIUS) / (IRIS_OUTER_RADIUS - IRIS_INNER_RADIUS);
    assert.ok(positions.getZ(i) - irisDepth(t) > .03, "fibers have real separation from the iris");
  }
  [mobile, desktop, repeat].forEach((geometry) => geometry.dispose());
});

test("the pupil ball floats clear of the iris bowl, covers its opening and stays inside the glass", () => {
  // Mirrors scene.js: the iris group (scale IRIS_SCALE, z -.18) and the pupil
  // group (z -.10) with their bounded gaze leads, at the pupil size extremes
  // (CTA focus plus the smallest hippus, and the largest hippus).
  const iris = createIrisGeometry(192, 40);
  const ball = new THREE.SphereGeometry(PUPIL_RADIUS, 80, 40);
  const lens = new THREE.Matrix4().compose(new THREE.Vector3(0, 0, PUPIL_LIFT), new THREE.Quaternion(), new THREE.Vector3(1, 1, PUPIL_DEPTH));
  const irisMatrix = new THREE.Matrix4(), pupilMatrix = new THREE.Matrix4(), toBall = new THREE.Matrix4();
  const quaternion = new THREE.Quaternion(), euler = new THREE.Euler(), point = new THREE.Vector3(), center = new THREE.Vector3();
  const gazes = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]];
  for (const pulse of [1 - .045 - .015, 1 + .015]) {
    for (const [gazeX, gazeY] of gazes) {
      irisMatrix.compose(new THREE.Vector3(gazeX * .052, -gazeY * .039, -.18),
        quaternion.setFromEuler(euler.set(-gazeY * .065, gazeX * .080, 0)), new THREE.Vector3(IRIS_SCALE, IRIS_SCALE, 1));
      pupilMatrix.compose(new THREE.Vector3(gazeX * .085, -gazeY * .062, -.10),
        quaternion.setFromEuler(euler.set(-gazeY * .048, gazeX * .065, 0)),
        new THREE.Vector3(PUPIL_SCALE * pulse, PUPIL_SCALE * pulse, 1)).multiply(lens);
      toBall.copy(pupilMatrix).invert();
      const positions = iris.getAttribute("position");
      for (let i = 0; i < positions.count; i++) {
        point.fromBufferAttribute(positions, i).applyMatrix4(irisMatrix).applyMatrix4(toBall);
        assert.ok(point.length() > PUPIL_RADIUS * 1.005, "no iris vertex may pierce the pupil ball");
      }
      // Seen along the view axis, the ball covers the whole opening.
      center.set(0, 0, 0).applyMatrix4(pupilMatrix);
      const silhouette = PUPIL_RADIUS * PUPIL_SCALE * pulse;
      for (let i = 0; i < 96; i++) {
        const a = i / 96 * Math.PI * 2;
        point.set(IRIS_INNER_RADIUS * Math.cos(a), IRIS_INNER_RADIUS * Math.sin(a), irisDepth(0)).applyMatrix4(irisMatrix);
        assert.ok(Math.hypot(point.x - center.x, point.y - center.y) < silhouette * .98, "the pupil must cover the iris opening");
      }
      const surface = ball.getAttribute("position");
      for (let i = 0; i < surface.count; i++) {
        point.fromBufferAttribute(surface, i).applyMatrix4(pupilMatrix);
        assert.ok((point.x / 1.66) ** 2 + (point.y / 1.66) ** 2 + (point.z / (1.66 * 1.03)) ** 2 < 1, "the pupil stays inside the glass");
      }
    }
  }
  iris.dispose();
  ball.dispose();
});
