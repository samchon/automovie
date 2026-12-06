import type { IAutoMovieRigidTransform } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "node:test";

import { ORIGIN } from "./ORIGIN";
import { readWorldFrameTarget } from "./readWorldFrameTarget";

/** A frame sliding along +x at 1 m/s, recording the seconds it is read at. */
function sliding(reads: number[]): (film: number) => IAutoMovieRigidTransform {
  return (film: number): IAutoMovieRigidTransform => {
    reads.push(film);
    return { position: { x: film, y: 0, z: 0 }, rotation: ORIGIN.rotation };
  };
}

test("reads a live world frame at each second, shaped at the origin", () => {
  const reads: number[] = [];
  const reader = readWorldFrameTarget(sliding(reads));
  assert.equal(reader.fixed, undefined);
  assert.deepEqual(reader.shape, { type: "world", transform: ORIGIN });
  assert.deepEqual(reads, []);
  assert.deepEqual(reader.at(2), {
    type: "world",
    transform: { position: { x: 2, y: 0, z: 0 }, rotation: ORIGIN.rotation },
  });
  assert.deepEqual(reads, [2]);
});

test("reads a fixed world frame once, at second zero", () => {
  const reads: number[] = [];
  const reader = readWorldFrameTarget(sliding(reads), true);
  assert.deepEqual(reads, [0]);
  assert.deepEqual(reader.fixed, reader.shape);
  assert.equal(reader.at(5), reader.fixed);
  assert.deepEqual(reads, [0]);
});
