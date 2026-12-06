import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { admitPolygonRotation } from "./admitPolygonRotation";

describe("admitPolygonRotation", (): void => {
  test("normalizes unit quaternions within squared-norm tolerance 1e-6", (): void => {
    const q = admitPolygonRotation(0, Math.SQRT1_2, 0, Math.SQRT1_2, "hips");
    assert.ok(Math.abs(q.length() - 1) < 1e-12);
    assert.ok(Math.abs(q.y - Math.SQRT1_2) < 1e-12);
    assert.ok(Math.abs(q.w - Math.SQRT1_2) < 1e-12);

    // Slightly off-unit within 1e-6 squared-norm tolerance is accepted and normalized.
    const near = admitPolygonRotation(0, 0, 0, 1 + 4e-7, "near");
    assert.ok(Math.abs(near.length() - 1) < 1e-12);
  });

  test("refuses quaternions whose squared norm differs from 1 by more than 1e-6", (): void => {
    assert.throws(
      (): unknown => admitPolygonRotation(0, 0, 0, 1.001, "head"),
      /Invalid polygon rotation: head/u,
    );
    assert.throws(
      (): unknown => admitPolygonRotation(0, 0, 0, 0, "zero"),
      /Invalid polygon rotation: zero/u,
    );
  });
});
