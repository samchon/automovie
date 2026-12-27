import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMoviePreparePhysicalGeometry } from "@automovie/interface";
import * as THREE from "three";

import { placeDisplayedBox } from "./placeDisplayedBox";

describe("placeDisplayedBox", (): void => {
  const box: THREE.Box3 = new THREE.Box3(new THREE.Vector3(-1, -2, -3), new THREE.Vector3(1, 2, 3));

  test("places an axis-aligned box with scaled half extents at the moved center", (): void => {
    const collider: IAutoMoviePreparePhysicalGeometry.ICollider | null = placeDisplayedBox(
      "crate",
      box,
      new THREE.Matrix4().makeScale(2, -1, 0.5).setPosition(10, 0, 0),
    );
    assert.equal(collider?.body, "crate");
    assert.equal(collider?.link, "root");
    assert.deepEqual(collider?.pose.position, new THREE.Vector3(10, 0, 0));
    assert.equal(collider?.shape.kind, "box");
    assert.deepEqual(
      collider?.shape.kind === "box" ? collider.shape.halfExtents : undefined,
      new THREE.Vector3(2, 2, 1.5),
    );
    assert.equal(collider?.shape.material, "displayed");
  });

  test("places a rotated box as an eight-point hull about its center", (): void => {
    const collider: IAutoMoviePreparePhysicalGeometry.ICollider | null = placeDisplayedBox(
      "crate",
      box,
      new THREE.Matrix4().makeRotationZ(Math.PI / 4).setPosition(0, 5, 0),
    );
    const points: THREE.Vector3[] =
      collider?.shape.kind === "hull" ? collider.shape.points.map((p) => new THREE.Vector3(p.x, p.y, p.z)) : [];
    assert.equal(points.length, 8);
    assert.deepEqual(collider?.pose.position, new THREE.Vector3(0, 5, 0));
    const centroid: THREE.Vector3 = points.reduce((sum, point) => sum.add(point), new THREE.Vector3());
    assert.ok(centroid.length() < 1e-12);
    for (const point of points) assert.ok(Math.abs(point.length() - AutoMovieGeometryMath.hypot(1, 2, 3)) < 1e-12);
  });

  test("refuses a projective or singular placement", (): void => {
    assert.equal(placeDisplayedBox("a", box, new THREE.Matrix4().makeScale(1, 0, 1)), null);
    assert.equal(placeDisplayedBox("a", box, new THREE.Matrix4().makePerspective(-1, 1, 1, -1, 1, 10)), null);
  });
});
