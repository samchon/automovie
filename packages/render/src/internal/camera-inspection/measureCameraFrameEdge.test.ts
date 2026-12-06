import {
  BoxGeometry,
  Mesh,
  MeshBasicMaterial,
  OrthographicCamera,
  PerspectiveCamera,
  type Vector3,
} from "three";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { measureCameraFrameEdge } from "./measureCameraFrameEdge";

test("measures the crossed side and extent from the closest extremal corner", () => {
  const camera = new PerspectiveCamera(90, 1, 0.1, 100);
  camera.position.z = 5;
  camera.updateMatrixWorld(true);
  const mesh = new Mesh(new BoxGeometry(1, 1, 1));

  for (const [x, side, extent] of [
    [0, null, 0],
    [5, "right", 2 / 9],
    [10, "right", 4 / 3],
    [-5, "left", 2 / 9],
    [0, null, 0],
  ] as const) {
    mesh.position.x = x;
    mesh.updateMatrixWorld(true);
    const measured = measureCameraFrameEdge({
      camera,
      meshes: [mesh],
      triangleBudget: 1000,
    });
    assert.ok(measured.success);
    if (side === null) {
      assert.equal(measured.type, "inside");
      continue;
    }
    assert.ok(measured.type === "crossed");
    assert.deepEqual(measured.crossings.map((crossing) => crossing.side), [side]);
    const [crossing] = measured.crossings;
    assert.ok(crossing?.extent !== undefined);
    assert.ok(Math.abs(crossing.extent - extent) <= 1e-12);
  }
});

test("refuses a subject with no drawable or an inverted certified bound", () => {
  const camera = new PerspectiveCamera(90, 1, 0.1, 100);
  camera.updateMatrixWorld(true);
  const request = { camera, meshes: undefined, triangleBudget: 1000 };
  const inverted = {
    min: { x: 1, y: 0, z: 0 },
    max: { x: 0, y: 1, z: 1 },
  };
  const refused = {
    success: false,
    reason: "No certified placed subject bounds for the delivery projection.",
  };
  assert.deepEqual(measureCameraFrameEdge(request), refused);
  assert.deepEqual(
    measureCameraFrameEdge({ ...request, bounds: inverted }),
    refused,
  );
});

test("confirms the side cut through a shared vertex map and refuses a short surface budget without opening it", () => {
  const geometry = new BoxGeometry(2, 1, 1, 4, 4, 4);
  const material = new MeshBasicMaterial();
  const mesh = new Mesh(geometry, material);
  mesh.position.set(0.75, 0, -1);
  mesh.updateMatrixWorld(true);
  const cropped = new PerspectiveCamera(90, 1, 1, 100);
  cropped.setViewOffset(800, 800, 200, 0, 600, 800);
  cropped.updateMatrixWorld(true);
  const orthographic = new OrthographicCamera(-1, 1.5, 1, -1, 1, 100);
  orthographic.updateMatrixWorld(true);
  try {
    for (const [camera, extent] of [
      [cropped, 1],
      [orthographic, 0.2],
    ] as const) {
      const vertices: Map<number, Vector3> = new Map();
      let opens: number = 0;
      const open = (): Map<number, Vector3> => {
        ++opens;
        return vertices;
      };
      const props = { camera, meshes: [mesh], triangleBudget: 192 };
      const refused = measureCameraFrameEdge({ ...props, triangleBudget: 191 }, open);
      assert.ok(refused.success && refused.type === "crossed");
      assert.deepEqual(refused.surface, {
        success: false,
        type: "over-budget",
        reason: "Frame-edge check needs more than 191 triangles.",
      });
      assert.equal(opens, 0);

      const shared = measureCameraFrameEdge(props, open);
      assert.deepEqual(shared, measureCameraFrameEdge(props));
      assert.ok(shared.success && shared.type === "crossed");
      assert.ok(shared.surface.success && shared.surface.type === "cut");
      assert.equal(shared.surface.triangles, 192);
      assert.deepEqual(shared.crossings.map(({ side }) => side), ["right"]);
      const [crossing] = shared.crossings;
      assert.ok(crossing?.extent !== undefined);
      assert.ok(Math.abs(crossing.extent - extent) <= 1e-12);
      assert.equal(opens, 1);
      assert.equal(vertices.size, 6 * 5 * 5);
    }
  } finally {
    geometry.dispose();
    material.dispose();
  }
});
