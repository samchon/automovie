import assert from "node:assert/strict";
import { test } from "vitest";

import type { IGapTurn } from "./IGapTurn";
import { placeGapTurn } from "./placeGapTurn";
import { readGapTurn } from "./readGapTurn";
import { reverseGapTurn } from "./reverseGapTurn";

type Point = readonly [number, number, number];

/** A vector that turns about the y axis. */
function turned([x, y, z]: Point, angle: number): Point {
  const [c, s]: [number, number] = [Math.cos(angle), Math.sin(angle)];
  return [c * x + s * z, y, c * z - s * x];
}

/** The frame that turns about the y axis, then moves. */
function frame(origin: Point, angle: number): Float64Array {
  return Float64Array.of(
    ...turned([1, 0, 0], angle), ...turned([0, 1, 0], angle), ...turned([0, 0, 1], angle), ...origin,
  );
}

test("a frame between two places far from the origin misses the even turn by no more than it states", (): void => {
  const extent: Float64Array = Float64Array.of(0, 0, 0, 1, 2, 3);
  const middle: Point = [0.5, 1, 1.5];
  const begin: number = 0.3;
  for (const far of [0, 1e6])
    // Beyond a quarter turn the pole is read in another way, and it may point either way.
    for (const angle of [0.5, 2, -2]) {
      const from: Point = [far, 2 * far, -far];
      const to: Point = [far + 3, 2 * far + 1, -far - 2];
      const forth: IGapTurn | null = readGapTurn(extent, frame(from, begin), frame(to, begin + angle));
      assert.ok(forth !== null);
      // Numbers near two million metres lie about 2e-10 m apart. The stated bound has to stay useful.
      assert.ok(forth.off < (far === 0 ? 1e-11 : 1e-6), `${forth.off}`);
      const back: IGapTurn = reverseGapTurn(forth);
      const [start, end]: [Point, Point] = [turned(middle, begin), turned(middle, begin + angle)];
      for (const share of [0, 0.25, 0.5, 0.75, 1])
        for (const placed of [placeGapTurn(forth, share), placeGapTurn(back, 1 - share)])
          for (let corner: number = 0; corner < 8; ++corner) {
            const point: number[] = [0, 1, 2].map((axis): number => extent[axis + (corner & (1 << axis) ? 3 : 0)]!);
            const arm: Point = turned(
              [point[0]! - middle[0], point[1]! - middle[1], point[2]! - middle[2]],
              begin + share * angle,
            );
            // The far origin is taken off first, so the expected place is told near zero.
            const miss: number[] = [0, 1, 2].map((axis): number => {
              const wanted: number =
                (1 - share) * start[axis]! + share * (to[axis]! - from[axis]! + end[axis]!) + arm[axis]!;
              return (
                placed[9 + axis]! - from[axis]! +
                placed[axis]! * point[0]! + placed[3 + axis]! * point[1]! + placed[6 + axis]! * point[2]! -
                wanted
              );
            });
            assert.ok(Math.hypot(...miss) <= forth.off, `${angle} at ${share}: ${miss.join(", ")}`);
          }
    }
});
