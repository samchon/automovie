import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import type { IWalkReachStance } from "../../locomotion/IWalkReachStance";
import type { ISide } from "./ISide";
import { preparePlaced } from "./preparePlaced";

interface ICall {
  hip: IAutoMovieVector3;
  solved: number | undefined;
}

function side(bearing: boolean, calls: ICall[]): ISide {
  return {
    joint: { x: 0.1, y: 0.9, z: -0.2 },
    weight: 1,
    named: undefined,
    bearing,
    stance: (hip: IAutoMovieVector3, solved?: number): IWalkReachStance => {
      calls.push({ hip, solved });
      return {
        end: { ankle: { x: hip.x, y: 0.08, z: hip.z }, rotation: { x: 0, y: 0, z: 0, w: 1 }, toes: 0 },
        contact: { x: hip.x, y: 0, z: hip.z },
        pitch: solved ?? 0,
      };
    },
    pitch: 4,
  };
}

test("solves a bearing leg once from the lowered joint and keeps it", () => {
  const calls: ICall[] = [];
  const placed: () => IWalkReachStance = preparePlaced(side(true, calls), 0.1);
  assert.deepEqual(calls, [{ hip: { x: 0.1, y: 0.8, z: -0.2 }, solved: 4 }]);
  assert.equal(placed(), placed());
  assert.equal(calls.length, 1);
});

test("solves a free leg from the lowered joint on each read", () => {
  const calls: ICall[] = [];
  const placed: () => IWalkReachStance = preparePlaced(side(false, calls), 0.1);
  assert.equal(calls.length, 0);
  placed();
  placed();
  assert.equal(calls.length, 2);
  assert.deepEqual(calls[1], { hip: { x: 0.1, y: 0.8, z: -0.2 }, solved: 4 });
});
