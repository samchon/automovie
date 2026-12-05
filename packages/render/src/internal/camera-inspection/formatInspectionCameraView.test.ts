import { assert, test } from "../../../../../test/src/support/unit";
import { formatInspectionCameraView } from "./formatInspectionCameraView";

test("formatInspectionCameraView writes a recorded camera as a fixed view text that draws it again", (): void => {
  function camera(patch: {
    position?: { x: number; y: number; z: number };
    up?: { x: number; y: number; z: number };
    projection?: "perspective" | "orthographic";
    metresPerPixel?: number | null;
  }) {
    return {
      view: "x",
      projection: patch.projection ?? "perspective",
      position: patch.position ?? { x: 0, y: 0, z: 5 },
      target: { x: 0, y: 0, z: 0 },
      up: patch.up ?? { x: 0, y: 1, z: 0 },
      fovDeg: 40,
      metresPerPixel: patch.metresPerPixel ?? null,
      near: 0.1,
      far: 100,
    };
  }
  assert.deepEqual(
    formatInspectionCameraView(camera({})),
    "0,0,5:0,0,0",
    "perspective",
  );
  assert.deepEqual(
    formatInspectionCameraView(
      camera({ projection: "orthographic", metresPerPixel: 0.1 }),
    ),
    "0,0,5:0,0,0@ortho=0.1",
    "orthographic",
  );
  assert.deepEqual(
    formatInspectionCameraView(camera({ up: { x: 1, y: 0, z: 0 } })),
    "0,0,5:0,0,0@up=1,0,0",
    "other up",
  );
  assert.deepEqual(
    formatInspectionCameraView(
      camera({ position: { x: 0, y: 5, z: 0 }, up: { x: 0, y: 0, z: -1 } }),
    ),
    "0,5,0:0,0,0@up=0,0,-1",
    "straight down",
  );
});
