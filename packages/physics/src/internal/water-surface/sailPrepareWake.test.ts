import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMotionWake, IAutoMovieVector3 } from "@automovie/interface";
import { sailPrepareWake } from "./sailPrepareWake";

function elevation(props: Omit<IAutoMovieMotionWake, "type">): (point: IAutoMovieVector3) => number {
  const result = sailPrepareWake(props);
  assert.ok(result.success);
  const read = result.value.at(0);
  return ({ x, z }) => read(x, z).height;
}

describe("sailPrepareWake", () => {
  test("normal and vertical speed agree with the moving profile", () => {
    const wake = sailPrepareWake({ speed: 5, length: 3.8, height: 1.45 });
    assert.ok(wake.success);
    const at = wake.value.at;
    const read = at(0);
    // Central differences at smooth points on the bow, arms and tail.
    const h: number = 1e-6;
    for (const [x, z] of [[0.1, 2.4], [-1.5, -3], [5, -4], [0.4, -9]] as const) {
      const { normal, velocity } = read(x, z);
      const dx: number = (read(x + h, z).height - read(x - h, z).height) / (2 * h);
      const dz: number = (read(x, z + h).height - read(x, z - h).height) / (2 * h);
      const dt: number = (at(h)(x, z).height - at(-h)(x, z).height) / (2 * h);
      assert.ok(nclose(normal.x / normal.y, -dx, 1e-8));
      assert.ok(nclose(normal.z / normal.y, -dz, 1e-8));
      assert.ok(nclose(velocity.y, dt, 1e-8));
    }
  });

  test("refuses an invalid wake before it can reach a sample", () => {
    for (const props of [{ speed: NaN }, { height: Infinity }, { length: Number.MIN_VALUE }]) {
      const wake = sailPrepareWake({ speed: 5, length: 3.8, height: 1.45, ...props });
      assert.ok(!wake.success);
      assert.equal(wake.axis, Object.keys(props)[0]);
    }
  });

  const points = [
    { x: 0, y: 0, z: 3 },
    { x: 1.5, y: 0, z: -2 },
    { x: 4, y: 0, z: -12 },
    { x: 0.3, y: 0, z: -30 },
  ];

  test("stays flat below the wake speed and for an empty hull", () => {
    for (const props of [
      { speed: 0.4, length: 6, height: 0.3 },
      { speed: 3, length: 0, height: 0.3 },
      { speed: 3, length: 6, height: 0 },
    ]) {
      const wake = elevation(props);
      for (const point of points) assert.equal(wake(point), 0);
    }
  });

  test("mirrors across the keel line and scales with the crest height", () => {
    const low = elevation({ speed: 4, length: 6, height: 0.2 });
    const high = elevation({ speed: 4, length: 6, height: 0.6 });
    for (const point of points) {
      assert.equal(low({ ...point, x: -point.x }), low(point));
      assert.ok(nclose(high(point), 3 * low(point), 1e-15));
    }
    assert.ok(points.some((point) => low(point) !== 0));
  });

  test("leaves the water ahead of the bow undisturbed", () => {
    const wake = elevation({ speed: 4, length: 6, height: 0.2 });
    assert.ok(Math.abs(wake({ x: 0, y: 0, z: 40 })) < 1e-9);
  });
});
