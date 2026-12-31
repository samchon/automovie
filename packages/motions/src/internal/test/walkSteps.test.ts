import assert from "node:assert/strict";
import { test } from "vitest";

import { inTurn } from "../../executable/cases/staged/inTurn";
import { walkHelpers } from "../locomotion/walkHelpers";
import { STAGE_START } from "./staging/STAGE_START";
import { assertNear } from "./staging/assertNear";
import { numberOf } from "./staging/numberOf";
import { walkSteps } from "./walkSteps";

test("along and turns follow the stated step counts and divide large turn angles without wrapping", (): void => {
  const steps = walkSteps.along({ legs: [{ z: 2, steps: 2 }, { x: 2, z: 2, turn: 90, steps: 2, turns: 2 }], ends: { degrees: 0, steps: 2 } });
  // 2 on leg 1 + 1 close + (2 + 1) turn + 2 on leg 2 + 1 close + (2 + 1) end turn = 12
  assert.equal(steps.length, 12);
  assert.equal(steps[7]?.turn, 90);
  // Zero displacement keeps the previous heading without degeneracy.
  const inPlace = walkSteps.along({ legs: [{ x: 0, z: 0, steps: 2 }] });
  assert.deepEqual(inPlace.map(({ turn }) => turn), [0, 0, 0]);
  // Sideward stride with authored facing keeps facing along the side step.
  const sideward = walkSteps.along({ legs: [{ x: 2, z: 0, steps: 2 }], faces: 0, closes: true });
  assert.deepEqual(sideward.map(({ turn }) => turn), [0, 0, 0, 0]);
  assert.equal(walkSteps.turns(90, 2).length, 3);
  assert.equal(walkSteps.turns(90, 3).length, 4);
  assert.deepEqual(walkSteps.turns(270, 4).map(({ turn }) => turn), [67.5, 135, 202.5, 270, 270]);
  assert.deepEqual(walkSteps.turns(360, 4).map(({ turn }) => turn), [90, 180, 270, 360, 360]);
});

test.each([1, 5, 9])("one pass over %i footfalls gives the end and every earlier landing", (count): void => {
  let reads = 0;
  const steps = Array.from({ length: count }, (_, i): walkSteps.IStep => ({
    side: i % 2 ? "left" : "right", waits: 0.25,
    get seconds() { ++reads; return 0.5; },
  }));
  const times = { seconds: 1, still: 0.3, loads: 0.35, shared: 0.22 };
  const landings: number[] = [];
  const end = walkSteps.lasts({ steps, ...times }, (before, second) => {
    assert.equal(before, landings.length);
    landings.push(second);
  });
  assert.equal(reads, count);
  assert.equal(landings.length, count + 1);
  assert.equal(end, landings[count]);
  // The first step waits, lets the weight go and flies its unshared part. Each later one waits and takes its time.
  for (const [before, second] of landings.entries())
    assertNear(second, before === 0 ? 0.3 : 0.3 + 0.25 + 0.35 + 0.78 * 0.5 + (before - 1) * 0.75, `landing ${before}`);
  // A landing of the one pass is to the last bit what a pass over only the steps before it gives.
  for (const [before, second] of landings.entries()) assert.equal(walkSteps.lasts({ steps: steps.slice(0, before), ...times }), second);
});

test("a walk lasts as long as its beats, with the stated share", (): void => {
  const walk = { ...inTurn(walkSteps.along({ legs: [{ z: 2, steps: 3 }] })), seconds: 0.6, shared: 0.4 };
  const { beats } = walkHelpers.parts({ ...walk, body: "a", stood: STAGE_START, by: "leg", still: 0.3, loads: 0.35, lifts: 0.055, on: "Sole", arms: null });
  assertNear(walkSteps.lasts(walk), beats.reduce((sum, { arrives }) => sum + numberOf(arrives), 0), "the last landing");
});
