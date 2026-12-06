import type { IAutoMovieRigidTransform } from "@automovie/interface";
import * as THREE from "three";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IFeaturesResult } from "./IFeaturesResult";
import { features } from "./features";

const transform: IAutoMovieRigidTransform = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };

function arrays(points: THREE.Vector3[]): number[][] {
  return points.map((point: THREE.Vector3): number[] => point.toArray());
}

test("puts a sphere's support at its centre, a diameter thick", () => {
  const result: IFeaturesResult = features({ id: "s", material: "m", transform, kind: "sphere", radius: 0.3 });
  assert.deepEqual(arrays(result.points), [[0, 0, 0]]);
  assert.equal(result.thickness, 0.6);
});

test("puts a capsule's support at both segment ends along y", () => {
  const result: IFeaturesResult = features({ id: "c", material: "m", transform, kind: "capsule", radius: 0.1, halfLength: 0.5 });
  assert.deepEqual(arrays(result.points), [[0, -0.5, 0], [0, 0.5, 0]]);
  assert.equal(result.thickness, 0.2);
});

test("puts a box's support at its eight corners, as thick as its thinnest side", () => {
  const result: IFeaturesResult = features({ id: "b", material: "m", transform, kind: "box", halfExtents: { x: 1, y: 0.25, z: 2 } });
  assert.equal(result.points.length, 8);
  assert.deepEqual(
    arrays(result.points).map((point: number[]): string => point.join(",")).sort(),
    ["-1,-0.25,-2", "-1,-0.25,2", "-1,0.25,-2", "-1,0.25,2", "1,-0.25,-2", "1,-0.25,2", "1,0.25,-2", "1,0.25,2"],
  );
  assert.equal(result.thickness, 0.5);
});

test("puts a hull's support at its points, as thick as its thinnest bounds side", () => {
  const result: IFeaturesResult = features({
    id: "h",
    material: "m",
    transform,
    kind: "hull",
    points: [{ x: 0, y: 0, z: 0 }, { x: 2, y: 0, z: 0 }, { x: 0, y: 3, z: 0.5 }],
  });
  assert.deepEqual(arrays(result.points), [[0, 0, 0], [2, 0, 0], [0, 3, 0.5]]);
  assert.equal(result.thickness, 0.5);
});
