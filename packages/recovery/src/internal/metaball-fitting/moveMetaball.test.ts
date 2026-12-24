import { nclose } from "@automovie/config";
import type { IAutoMovieMetaball } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createMetaballBox } from "../test/createMetaballBox";
import type { IMetaballSurface } from "./IMetaballSurface";
import { createMetaball } from "./createMetaball";
import { moveMetaball } from "./moveMetaball";

describe("moveMetaball", (): void => {
  const surface: IMetaballSurface = createMetaballBox([2, 4, 6]);
  const ball: IAutoMovieMetaball.IBall = createMetaball("ball", [0, 0, 0], 0.5, 8);

  test("changes the visible size and the hardness apart from each other", (): void => {
    // At hardness 8 the support is √2 times the visible size. At 27 it is
    // √(3/2) times, since 1 - 27^(-1/3) = 2/3.
    assert.ok(nclose(ball.radius, 0.5 * Math.SQRT2, 1e-12));
    const moved: IAutoMovieMetaball.IBall =
      moveMetaball(ball, [0.1, 0.2, 0.3, Math.log(2), Math.log(26 / 7)], surface)!;
    assert.deepEqual(moved.center, [0.1, 0.2, 0.3]);
    assert.ok(nclose(moved.strength, 27, 1e-9) && nclose(moved.radius, Math.sqrt(1.5), 1e-9));
    // A stated hardness has no fifth unknown.
    assert.equal(moveMetaball(ball, [0, 0, 0, 1], surface)!.strength, 8);
  });

  test("keeps the centre within the surface and the values within the numbers", (): void => {
    assert.ok(moveMetaball(ball, [0, 0, 2.9, 0, 0], surface));
    assert.equal(moveMetaball(ball, [0, 0, 3.1, 0, 0], surface), null);
    assert.equal(moveMetaball(ball, [0, 0, 0, 1000, 0], surface), null);
    assert.equal(moveMetaball(ball, [0, 0, 0, 0, 1000], surface), null);
    // A hardness of exactly one has no visible size.
    assert.equal(moveMetaball(ball, [0, 0, 0, 0, -1000], surface), null);
  });
});
