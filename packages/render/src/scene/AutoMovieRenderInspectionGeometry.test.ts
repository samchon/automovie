import { AutoMovieRenderInspectionGeometry } from "@automovie/render";
import * as THREE from "three";

import { assert, describe, test } from "../../../../test/src/support/unit";

describe("AutoMovieRenderInspectionGeometry", (): void => {
  test("measures bounds, edges, paths and collision parts through the package entry", (): void => {
    const cube: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial());
    cube.name = "box";
    const root: THREE.Scene = new THREE.Scene();
    root.add(cube);
    root.updateMatrixWorld(true);
    const bounds = { min: { x: -0.5, y: -0.5, z: -0.5 }, max: { x: 0.5, y: 0.5, z: 0.5 } };
    assert.deepEqual(AutoMovieRenderInspectionGeometry.measureBounds(root), bounds);
    assert.equal(AutoMovieRenderInspectionGeometry.measureEdges({ mesh: cube, path: "box" }).marks[0]!.path, "box/edge");
    assert.deepEqual(
      AutoMovieRenderInspectionGeometry.measurePaths({ objects: [{ path: "box", object: cube }], marks: [], choose: () => true }),
      [{ path: "box", ...bounds }],
    );
    const collected = AutoMovieRenderInspectionGeometry.collectCollisionParts({ root }, { posedVertices: 1_000_000 });
    assert.deepEqual(collected.parts.map(({ id }) => id), ["box"]);
  });
});
