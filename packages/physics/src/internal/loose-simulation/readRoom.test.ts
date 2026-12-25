import assert from "node:assert/strict";
import { test } from "vitest";

import type { ILooseRoom } from "./ILooseRoom";
import { readRoom } from "./readRoom";

test("what was read before bounds the distance by the way in the axes of the solid", (): void => {
  const room: Pick<ILooseRoom, "gaps" | "spots"> = {
    gaps: Float64Array.of(0.5, -Infinity),
    spots: Float64Array.of(1, 0, 0, 0, 0, 0),
  };
  const here: Float64Array = new Float64Array(3);
  const ask = (
    pose: readonly number[],
    place: readonly number[],
    slot: number = 0,
  ): number =>
    readRoom(
      room,
      slot,
      Float64Array.from(pose),
      0,
      Float64Array.from(place),
      0,
      here,
    );
  const near = (value: number, expected: number): void =>
    assert.ok(Math.abs(value - expected) <= 1e-12, `${value}`);

  near(ask([0, 0, 0, 0, 0, 0, 1], [1, 0.2, 0]), 0.3);
  // A solid that turns and goes with the point leaves the distance as it was.
  near(ask([0, 0, 3, 0, 0, Math.SQRT1_2, Math.SQRT1_2], [0, 1, 3]), 0.5);
  near(here[0]!, 1);
  assert.equal(ask([0, 0, 0, 0, 0, 0, 1], [9, 9, 9], 1), -Infinity);
});
