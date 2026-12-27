import assert from "node:assert/strict";
import { test } from "vitest";

import { firstCorners } from "./firstCorners";

test("corners at one place have the number of the first of them, and any other place has its own", (): void => {
  const [near, far]: readonly [number, number] = [1, 1 + Number.EPSILON];
  assert.deepEqual([...firstCorners(Float64Array.of(
    near, 2, 3, far, 2, 3, 3, 2, near, near, 2, 3, 0, 0, 0, -0, 0, -0,
  ))], [0, 1, 2, 0, 4, 4]);
  assert.equal(firstCorners(new Float64Array(0)).length, 0);

  // A lattice whose corners each stand there three times, in an order that is not that of the lattice.
  const corners: readonly (readonly number[])[] = Array.from({ length: 3 * 343 }, (_, at) => {
    const place: number = (at * 100) % 343;
    return [place % 7, Math.floor(place / 7) % 7, Math.floor(place / 49)].map((one) => (one - 3) / 10);
  });
  const texts: readonly string[] = corners.map((one) => one.map((value) => value + 0).join());
  assert.equal(new Set(texts).size, 343);
  assert.deepEqual([...firstCorners(Float64Array.from(corners.flat()))], texts.map((text) => texts.indexOf(text)));
});
