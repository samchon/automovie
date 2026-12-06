import { Box3, Matrix4, Vector3 } from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { projectedRectangle } from "./projectedRectangle";

describe("projectedRectangle", (): void => {
  test("projects the box's corners through an identity projection and clips to the picture", (): void => {
    const box: Box3 = new Box3(new Vector3(-0.5, -0.25, 0), new Vector3(0.5, 0.25, 1));
    assert.deepEqual(projectedRectangle(box, new Matrix4()), { minX: -0.5, minY: -0.25, maxX: 0.5, maxY: 0.25 });
    const wide: Box3 = new Box3(new Vector3(-3, -3, 0), new Vector3(3, 3, 1));
    assert.deepEqual(projectedRectangle(wide, new Matrix4()), { minX: -1, minY: -1, maxX: 1, maxY: 1 });
  });

  test("covers the whole picture when any corner lies at or behind the eye", (): void => {
    const behind: Matrix4 = new Matrix4().set(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0);
    const box: Box3 = new Box3(new Vector3(-0.5, -0.5, -1), new Vector3(0.5, 0.5, 1));
    assert.deepEqual(projectedRectangle(box, behind), { minX: -1, minY: -1, maxX: 1, maxY: 1 });
  });
});
