import { nclose } from "@automovie/config";
import type {
  IAutoMovieCompilerVerdict,
  IAutoMovieEnvironmentCollisionShape,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMoviePhysicsClearance as C } from "./AutoMoviePhysicsClearance";
import type { IAutoMoviePhysicsSweep } from "./IAutoMoviePhysicsSweep";

function point(x: number, y: number = 0): IAutoMovieVector3 {
  return { x, y, z: 0 };
}

const sphere: IAutoMovieEnvironmentCollisionShape = {
  id: "a", entryId: "ball", partId: "skin", anchored: true, material: null,
  geometry: { kind: "sphere", radius: 1 },
  frame: { position: point(2), rotation: { x: 0, y: 0, z: 0, w: 1 } },
  bounds: { min: { x: 1, y: -1, z: -1 }, max: { x: 3, y: 1, z: 1 } },
};

test("a cast detects entry and simultaneous witnesses despite a clear endpoint", () => {
  const result: IAutoMoviePhysicsSweep = C.sweep(point(0), point(4), 0.5, [
    sphere, { ...sphere, id: "b" },
  ]);
  assert.ok(result.type === "hit" && result.safe !== null && result.safe < result.hit);
  assert.ok(nclose(result.hit, 1 / 8, Number.EPSILON));
  assert.deepEqual(result.ids, ["a", "b"]);
  assert.deepEqual(C.sweep(point(2), point(2), 0, [sphere]),
    { type: "hit", hit: 0, safe: null, ids: ["a"] });
  assert.equal(C.sweep(point(0), point(1), 0, [sphere]).type, "hit");
  assert.equal(C.sweep(point(0, 2), point(4, 2), 0, [sphere]).type, "clear");
  const invalid: IAutoMoviePhysicsSweep = C.sweep(point(0), point(1), -1, [sphere]);
  assert.ok(invalid.type === "uncertain" && invalid.reason.length > 0);
  assert.deepEqual(invalid.interval, [0, 1]);
});

test("the hole interior is open and its rim belongs to the ground", () => {
  const square = (r: number): { x: number; z: number }[] =>
    [{ x: -r, z: -r }, { x: r, z: -r }, { x: r, z: r }, { x: -r, z: r }];
  const sheet: IAutoMovieEnvironmentCollisionShape = {
    ...sphere, bounds: { min: { x: -2, y: 0, z: -2 }, max: { x: 2, y: 0, z: 2 } },
    frame: { ...sphere.frame, position: point(0) },
    geometry: {
      kind: "ground", spaceId: "space", surfaceId: "floor", key: "floor",
      boundary: square(2), holes: [square(1)], rule: { kind: "constant", value: 0 },
    },
  };
  assert.ok(nclose(C.point(point(0), sheet)!, 1, 0));
  assert.equal(C.sweep(point(0, 1), point(0, -1), 0, [sheet]).type, "clear");
  assert.equal(C.sweep(point(1, 1), point(1, -1), 0, [sheet]).type, "hit");
});

test("a clearance proof needs coverage between samples", () => {
  const times: number[] = [];
  const proof: IAutoMovieCompilerVerdict = C.certify(0, 1, 1, 1, 0, 0, (time) => {
    times.push(time);
    return 1;
  });
  assert.equal(proof.type, "proof");
  assert.deepEqual(times, [0, 1, 0.5]);
  assert.deepEqual(C.certify(0, 1, 1, 0, 0, 0, (t) => Math.abs(t - 0.5)),
    { type: "violation", representation: "proxy", witness: { filmTime: 0.5 } });
  assert.equal(C.certify(0, 1, null, 0, 0, 0, () => 1).type, "undecided");
  assert.equal(C.certify(1, 1, null, null, 0, 0, () => 1).type, "proof");
  assert.equal(C.certify(0, 1, null, null, 0, 0, (t) => 1 - t).type, "violation");
  assert.equal(C.certify(0, 1, 0, 0, 0, 1, () => 1).type, "undecided");
  assert.equal(C.certify(1, 1 + Number.EPSILON, 2, 0, 0, 0, () => Number.EPSILON).type,
    "undecided");
});
