import { AutoMovieCoreQuaternion } from "@automovie/core";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IFitted } from "../body-kinematics/prepare-human-grasp-search/IFitted";
import type { IHumanGraspPlacement } from "../grasp/IHumanGraspPlacement";
import { graspPlacement } from "../grasp/graspPlacement";
import { PUT_DOWN_HEADINGS } from "./PUT_DOWN_HEADINGS";
import { rankPutDownHeadings } from "./rankPutDownHeadings";

test("fits one clear winner lazily and every other heading once in stable order", () => {
  const choices: IHumanGraspPlacement[] = PUT_DOWN_HEADINGS.map(
    (turn: number): IHumanGraspPlacement => graspPlacement(turn, 0, {
      point: { x: 0, y: 0, z: 0 },
      rotation: AutoMovieCoreQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(turn),
    }),
  );
  const seen: number[] = [];
  let initial: number = 0;
  function fit(placement: IHumanGraspPlacement): IFitted {
    seen.push(placement.turn);
    return {
      shown: placement.wrist,
      pose: { skeleton: "test", root: null, joints: [] },
      miss: placement.turn === 0 ? initial : 0,
      judged: 0,
      departure: 0,
    };
  }
  const ranked: ReturnType<typeof rankPutDownHeadings> = rankPutDownHeadings(choices, fit);
  const first: ReturnType<typeof ranked.next> = ranked.next();
  assert.ok(!first.done);
  assert.equal(first.value.turn, 0);
  assert.deepEqual(seen, [0]);
  const expected: number[] = [...PUT_DOWN_HEADINGS].sort(
    (a: number, b: number): number => Math.abs(a) - Math.abs(b),
  );
  assert.deepEqual([...ranked].map(({ turn }) => turn), expected.slice(1));
  assert.equal(seen.length, choices.length);
  assert.equal(new Set(seen).size, choices.length);

  seen.length = 0;
  initial = 0.15;
  const next: number[] = [...rankPutDownHeadings(choices, fit)].map(({ turn }) => turn);
  assert.deepEqual(next.slice(0, 3), [-15, 0, 15]);
  assert.equal(seen.length, choices.length);
  assert.equal(new Set(seen).size, choices.length);
});
