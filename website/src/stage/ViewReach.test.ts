import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import { ViewReach } from "./ViewReach";

test("keeps the grid below the radius immediately before a decimal boundary", () => {
  for (const exponent of [-9, -4, -1, 0, 1, 2, 9]) {
    const boundary = Number("1e" + exponent);
    const below = boundary - boundary * Number.EPSILON;
    assert.equal(ViewReach.cell(below), Number("1e" + (exponent - 1)));
    assert.equal(ViewReach.cell(boundary), boundary);
    assert.equal(ViewReach.cell(boundary + boundary * Number.EPSILON), boundary);
  }
});

/** Half the height the picture shows at a distance, metres. */
function shown(camera: THREE.PerspectiveCamera, away: number): number {
  return away * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
}

test("a ring and a ship are seen whole, in detail and drawn from front to back", (): void => {
  for (const radius of [0.01, 1, 100]) {
    const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(35, 1);
    const near: number = ViewReach.distance(camera, radius, 0);
    const far: number = ViewReach.distance(camera, radius, Infinity);
    assert.ok(shown(camera, near) < radius / 50, `${radius} m is seen in detail`);
    assert.ok(shown(camera, far) > radius * 5, `${radius} m is seen from afar`);
    const framed: number = radius * 5;
    assert.equal(ViewReach.distance(camera, radius, framed), framed);

    for (const away of [near, framed, far]) {
      ViewReach.fitDepth(camera, radius, away);
      assert.ok(camera.near > 0 && camera.near < away, `${radius} m from ${away} m`);
      // Every point of the subject that stands before the camera is drawn.
      assert.ok(camera.near <= Math.max(away - radius, away * 0.01));
      assert.ok(camera.far >= away + radius);
      // A 24-bit depth buffer tells apart a thousandth of the radius at the middle.
      const step: number = (away * away) / (camera.near * 2 ** 24);
      assert.ok(step < radius / 1000, `${radius} m from ${away} m parts ${step} m`);
    }
  }
});

test("the whole subject touches the nearer edge of a wide and of a narrow picture", (): void => {
  for (const aspect of [0.5, 1, 2]) {
    const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(35, aspect);
    const away: number = ViewReach.whole(camera, 3);
    // The sine of the angle that a sphere of the radius fills from there.
    const half: number = Math.asin(3 / away);
    const upright: number = THREE.MathUtils.degToRad(35 / 2);
    const across: number = Math.atan(Math.tan(upright) * aspect);
    assert.ok(Math.abs(half - Math.min(upright, across)) < 1e-12, `${aspect}`);
  }
});

test("a camera stands on the side that its azimuth names and faces the target", (): void => {
  const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(35, 1);
  const target: THREE.Vector3 = new THREE.Vector3(1, 2, 3);
  ViewReach.stand(camera, target, { azimuth: 90, elevation: 0 }, 5);
  assert.ok(camera.position.distanceTo(new THREE.Vector3(6, 2, 3)) < 1e-9);
  assert.ok(camera.getWorldDirection(new THREE.Vector3()).distanceTo(new THREE.Vector3(-1, 0, 0)) < 1e-9);
});

test("the floor grid has a power of ten that fits the subject and reaches past it", (): void => {
  for (const [radius, side] of [[0.01, 0.01], [0.05, 0.01], [0.6, 0.1], [1, 1], [3, 1], [120, 100]] as const) {
    const got: number = ViewReach.cell(radius);
    assert.ok(Math.abs(got / side - 1) < 1e-9, `${radius} m stands on cells of ${got} m`);
    const box: THREE.Box3 = new THREE.Box3(
      new THREE.Vector3(-radius, 0, -radius),
      new THREE.Vector3(radius, radius, radius),
    );
    const xs: number[] = ViewReach.floor(box, got).filter((_, i: number): boolean => i % 3 === 0);
    assert.ok(Math.min(...xs) <= -radius && Math.max(...xs) >= radius);
    assert.ok(xs.length < 200, "the grid stays light");
  }
});
