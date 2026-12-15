import { AutoMovieCoreMath, AutoMovieCoreQuaternion } from "@automovie/core";
import type { IAutoMovieResolvedBone } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { verifyPickUpRepair } from "./verifyPickUpRepair";

const held: IAutoMovieResolvedBone = {
  bone: "leftHand",
  localRotation: AutoMovieCoreQuaternion.identity(),
  worldPosition: { x: 0, y: 0, z: 0 },
  worldRotation: AutoMovieCoreQuaternion.identity(),
};

test("rejects drift and roll between matching held keys at the earliest affected film second", () => {
  for (const displaced of [
    { ...held, worldPosition: { x: 0, y: 0.01, z: 0 } },
    { ...held, worldRotation: { x: 0, y: 0, z: 1, w: 0 } },
  ]) {
    const visits: number[] = [];
    const errors = verifyPickUpRepair(
      new Set([1, 0.75, 0.25, 0.5]), 0.5, 1, "actor", "left", 10,
      (time, at, baseline) => {
        if (baseline) visits.push(at);
        return { success: true, value: !baseline && (time === 0.25 || time === 0.75) ? displaced : held };
      },
    );
    assert.deepEqual(visits, [0.5, 0.75]);
    assert.equal(errors?.[0]?.location?.filmTime, 10.75);
    assert.match(errors![0]!.reason, /held wrist/);
  }
});

test("a moving grip compares both paths at the same outgoing second", () => {
  const reads: number[] = [];
  assert.equal(verifyPickUpRepair(
    new Set([0.25, 0.5, 0.75, 1]), 0.5, 1, "actor", "left", 0,
    (_, at) => {
      reads.push(at);
      return { success: true, value: { ...held, worldPosition: { x: at, y: 0, z: 0 } } };
    },
  ), undefined);
  const last: number = AutoMovieCoreMath.adjacentFloat64(1, false);
  assert.deepEqual(reads, [0.25, 0.5, 0.5, 0.75, 0.75, last, last]);
});
