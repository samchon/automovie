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

test("a walk lasts as long as its beats, with the stated share", (): void => {
  const walk = { ...inTurn(walkSteps.along({ legs: [{ z: 2, steps: 3 }] })), seconds: 0.6, shared: 0.4 };
  const { beats } = walkHelpers.parts({ ...walk, body: "a", stood: STAGE_START, by: "leg", still: 0.3, loads: 0.35, lifts: 0.055, on: "Sole", arms: null });
  assertNear(walkSteps.lasts(walk), beats.reduce((sum, { arrives }) => sum + numberOf(arrives), 0), "the last landing");
});
