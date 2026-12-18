import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { joinHumanLimbGoals } from "./joinHumanLimbGoals";

const Y: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const X: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
const contact: IAutoMovieVector3 = { x: 0.08, y: 0, z: 0 };

function turned(axis: IAutoMovieVector3, degrees: number): IAutoMovieQuaternion {
  return AutoMovieCoreQuaternion.prepareAxisAngle(axis)(degrees);
}

/** A hand turned as given, its contact resting on one fixed site. */
function resting(
  rotation: IAutoMovieQuaternion,
  extra: Partial<IAutoMovieHumanLimbGoal> = {},
): IAutoMovieHumanLimbGoal {
  return {
    point: AutoMovieCoreVector3.subtract(
      { x: 0.2, y: 1.2, z: 0.4 },
      AutoMovieCoreQuaternion.rotateVector(rotation, contact),
    ),
    bend: { x: 0, y: 1, z: 0 },
    rotation,
    contact,
    ...extra,
  };
}

test("joins equal goals, whatever their elbows are guided toward", () => {
  const goal: IAutoMovieHumanLimbGoal = resting(turned(Y, 30));
  assert.equal(joinHumanLimbGoals(goal, goal), null);
  assert.equal(
    joinHumanLimbGoals(goal, { ...goal, bend: { x: 1, y: 0, z: 1 } }),
    null,
  );
});

test("keeps fixed hands apart at one site when their turns differ", () => {
  const gap: ReturnType<typeof joinHumanLimbGoals> = joinHumanLimbGoals(
    resting(turned(Y, 0), { freedom: { type: "fixed" } }),
    resting(turned(Y, 40), { freedom: { type: "fixed" } }),
  );
  assert.ok(gap !== null);
  assert.ok(gap.distance < 1e-9);
  assert.ok(Math.abs(gap.turn - 40) < 1e-6);
});

test("joins a turn the contact leaves free and no other", () => {
  const spin: Partial<IAutoMovieHumanLimbGoal> = {
    freedom: { type: "slab", normal: Y },
  };
  assert.equal(
    joinHumanLimbGoals(resting(turned(Y, 0), spin), resting(turned(Y, 70), spin)),
    null,
  );
  assert.ok(
    joinHumanLimbGoals(resting(turned(X, 0), spin), resting(turned(X, 70), spin)) !== null,
  );
  // One side's freedom is enough: the fixed hand's pose also meets the palm.
  assert.equal(
    joinHumanLimbGoals(
      resting(turned(Y, 0), spin),
      resting(turned(Y, 70), { freedom: { type: "fixed" } }),
    ),
    null,
  );
});

test("keeps two placed elbows apart and sites that lie apart", () => {
  const goal: IAutoMovieHumanLimbGoal = resting(turned(Y, 0), { bendPlaced: true });
  const elbow: ReturnType<typeof joinHumanLimbGoals> = joinHumanLimbGoals(goal, {
    ...goal,
    bend: { x: 0.1, y: 1, z: 0 },
  });
  assert.ok(elbow !== null && Math.abs(elbow.bend - 0.1) < 1e-9);
  const away: ReturnType<typeof joinHumanLimbGoals> = joinHumanLimbGoals(goal, {
    ...goal,
    point: AutoMovieCoreVector3.add(goal.point, { x: 0, y: 0, z: 0.05 }),
  });
  assert.ok(away !== null && Math.abs(away.distance - 0.05) < 1e-9);
});
