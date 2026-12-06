import type {
  IAutoMovieMotionHumanPreparedRoot,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "node:test";

import { prepareReadPreparedVector } from "../prepared-track-sampling/prepareReadPreparedVector";
import { carryHumanRootEntryVelocity } from "./carryHumanRootEntryVelocity";

test("carries a signed opening velocity while preserving the next key and later path", () => {
  const coefficients: readonly number[] = Object.freeze([
    0, 1, 1, 0, -1, 2, 2, 2, 1, -1, 3, 0,
  ]);
  const source: IAutoMovieMotionHumanPreparedRoot = {
    type: "root",
    start: 2,
    end: 7,
    input: "settle",
    position: { times: [2, 4, 7], width: 3, degree: 1, coefficients },
    rotation: {
      times: [2],
      width: 4,
      degree: 0,
      coefficients: [0, 0, 0],
      origins: [0, 0, 0, 1],
    },
  };
  assert.equal(carryHumanRootEntryVelocity(source, undefined), source);
  assert.equal(
    carryHumanRootEntryVelocity(source, { x: 0, y: 0, z: 0 }),
    source,
  );

  const carried: IAutoMovieMotionHumanPreparedRoot = carryHumanRootEntryVelocity(
    source,
    { x: -2, y: 4, z: 0 },
  );
  const read: (time: number) => IAutoMovieVector3 = prepareReadPreparedVector(
    carried.position,
  );
  assert.equal(carried.input, "settle");
  assert.equal(carried.rotation, source.rotation);
  assert.equal(carried.position.degree, 5);
  assert.notEqual(carried.position.coefficients, coefficients);
  assert.deepEqual(carried.position.coefficients.slice(18), [
    2, 2, 0, 0, 0, 0, 1, -1, 0, 0, 0, 0, 3, 0, 0, 0, 0, 0,
  ]);
  assert.deepEqual([read(6), read(4), read(1)], [
    { x: 6, y: -1, z: 3 },
    { x: 2, y: 1, z: 3 },
    { x: 0, y: 1, z: -1 },
  ]);
  // The carry contributes 5/16 s per component at the opening half-span.
  const middle: IAutoMovieVector3 = read(3);
  assert.ok(Math.abs(middle.x - 0.375) < 1e-12);
  assert.ok(Math.abs(middle.y - 2.25) < 1e-12);
  assert.equal(middle.z, 1);
  assert.deepEqual(read(3), middle);
});
