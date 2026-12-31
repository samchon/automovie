import type { IAutoMovieFrameReference, IAutoMovieInstantReference, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { walkerSteps } from "./walkerSteps";

const placeOf = (frame: IAutoMovieFrameReference): IAutoMovieVector3 => {
  assert.ok(frame.type === "offset");
  return frame.by.position;
};
const offsetOf = (instant: IAutoMovieInstantReference): number => {
  assert.ok(instant.type === "instant");
  const { offset = 0 } = instant;
  assert.ok(typeof offset === "number");
  return offset;
};

describe("walkerSteps", (): void => {
  test("there is no positive reserve without a stand or with all corners at one point", () => {
    assert.equal(insideOf([]), -Infinity);
    const point = { x: 0.03, z: 0.04 };
    assert.ok(Math.abs(insideOf([point, point]) + 0.05) < 1e-12);
    assert.ok(insideOf([{ x: 0, z: 0 }]) <= 0);
  });

  test.each([
    { legs: 4, load: 0, sole: { x: 0, z: 0 }, reserve: 0.004 },
    // A load of 0.3 kg is carried 0.2 m ahead of 20 kg.
    { legs: 4, load: 0.003, sole: { x: 0, z: 0 }, reserve: 0.003 },
    { legs: 6, load: 0, sole: { x: 0, z: 0 }, reserve: 0.03 },
    { legs: 2, load: 0, sole: { x: 0.11, z: 0.06 }, reserve: 0.009 },
  ])("the feet of $legs legs stand around an even trunk with a load $load m ahead", ({ legs, load, sole, reserve }): void => {
    const [speed, passes] = [0.24, 3];
    const { steps: { ends, beside, period: { most: period } }, seconds } = walkerSteps({ legs, height: 0.52, speed, passes });
    assert.ok(typeof period === "number");
    const stands = [
      ...ends.flatMap(({ phase, contacts }) => contacts.flatMap(({ a, from, to }) => {
        assert.ok(typeof phase === "number" && typeof from === "number" && typeof to === "number");
        const { x, z } = placeOf(a);
        return Array.from({ length: passes }, (_, pass) => ({ x, z: z + speed * period * pass, from: period * (pass + phase + from), to: period * (pass + phase + to) }));
      })),
      ...beside.map(({ a, from, to }) => ({ ...placeOf(a), from: offsetOf(from), to: to === null ? seconds : offsetOf(to) })),
    ];
    const changes = [...new Set(stands.flatMap(({ from, to }) => [from, to]))].filter((second) => second <= seconds).sort((a, b) => a - b);
    assert.deepEqual([changes[0], changes.at(-1)], [0, seconds]);
    // The same feet stand between two changes, and the trunk goes evenly, so it is nearest to their border at one of both.
    for (const [index, end] of changes.entries()) {
      const begin: number | undefined = changes[index - 1];
      if (begin === undefined || end - begin < 1e-9) continue;
      const corners = stands.filter(({ from, to }) => from < (begin + end) / 2 && to > (begin + end) / 2)
        .flatMap(({ x, z }) => [-1, 1].flatMap((side) => [-1, 1].map((way) => ({ x: x + side * sole.x, z: z + way * sole.z }))));
      for (const second of [begin, end]) {
        const inside: number = insideOf(corners.map(({ x, z }) => ({ x, z: z - speed * second - load })));
        assert.ok(inside >= reserve, `${inside} m at ${second}`);
      }
    }
  });
});

/** Metres by which the origin lies inside the outline of corners, negative outside. Of all lines through two corners its nearest edge is the nearest. */
function insideOf(corners: readonly { readonly x: number; readonly z: number }[]): number {
  if (corners.length === 0) return -Infinity;
  let reserve = Infinity;
  for (const one of corners)
    for (const other of corners) {
      const [x, z] = [other.z - one.z, one.x - other.x];
      const length: number = Math.sqrt(x * x + z * z);
      if (length < 1e-9) continue;
      let edge = -Infinity;
      for (const corner of corners)
        edge = Math.max(edge, (corner.x * x + corner.z * z) / length);
      reserve = Math.min(reserve, edge);
    }
  if (reserve !== Infinity) return reserve;
  const { x, z } = corners[0]!;
  return -Math.sqrt(x * x + z * z);
}
