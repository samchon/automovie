import assert from "node:assert/strict";
import { test } from "node:test";
import { BoxGeometry, Mesh, PerspectiveCamera } from "three";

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
    assert.ok(Math.abs(measured.crossings[0]!.extent! - extent) <= 1e-12);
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
