import {
  AutoMovieArchetypeControl,
  AutoMovieArchetypePotteryWheel,
} from "@automovie/archetypes";
import { AutoMovieCoreEntity } from "@automovie/core";
import type {
  IAutoMovieEntity,
  IAutoMovieMotionEntityPlan,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionFixture } from "./AutoMovieMotionFixture";
import { playMovementRig } from "../../../internal/test/motions/entity/playMovement";
import { requireArchetypeFixture } from "../../../internal/test/requireArchetypeFixture";

// A stock selector dial's knob, turning 45 degrees either way, stands for a
// swing's or seesaw's pivot.
const dial = (): IAutoMovieEntity =>
  AutoMovieCoreEntity.fromModel(
    requireArchetypeFixture(AutoMovieArchetypeControl.create({ kind: "dial" })),
  );
const placement: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};
const names = (plan: IAutoMovieMotionEntityPlan): string[] =>
  plan.instants.map((instant) => instant.name);

/** A pumped swing widens each half swing and names its turning points. */
test("a pumped swing widens its arc and names each turn", (): void => {
  const plan: IAutoMovieMotionEntityPlan = playMovementRig(
    AutoMovieMotionFixture.swing({
      entity: dial(),
      placement,
      hanger: "dial",
      length: 2,
      start: 20,
      epoch: 0,
      halves: 4,
      pumps: 4,
      increment: 5,
    }),
  );
  assert.ok(names(plan).includes("turn1"), `${names(plan)}`);
  const widest: number[] = plan.instants
    .filter((instant) => instant.name.startsWith("turn"))
    .map((instant) => Math.abs(plan.pose(instant.time).travels.dial!));
  for (let i: number = 1; i < widest.length; ++i)
    assert.ok(widest[i]! > widest[i - 1]!, `${widest}`);
});

/** A seesaw holds level, drops to one stop and each push sends it across. */
test("a seesaw drops on release and each push sends it to the other stop", (): void => {
  const plan: IAutoMovieMotionEntityPlan = playMovementRig(
    AutoMovieMotionFixture.seesaw({
      entity: dial(),
      placement,
      beam: "dial",
      limit: 20,
      settle: 1,
      rock: 1,
      pushes: [3],
    }),
  );
  assert.deepEqual(names(plan), ["release", "landed", "push1", "land1"]);
  assert.equal(plan.pose(0.5).travels.dial, 0);
  assert.ok(Math.abs(plan.pose(2.5).travels.dial! - 20) <= 1e-6);
  assert.ok(Math.abs(plan.pose(4.5).travels.dial! + 20) <= 1e-6);
});

/** A turntable follows the push and coasts on at the release's speed. */
test("a turntable coasts on at the speed it is let go with", (): void => {
  const plan: IAutoMovieMotionEntityPlan = playMovementRig(
    AutoMovieMotionFixture.turntable({
      // A potter's wheel head turns without end.
      entity: AutoMovieCoreEntity.fromModel(
        AutoMovieArchetypePotteryWheel.create(),
      ),
      placement,
      spindle: "head",
      push: { type: "minimum-jerk", start: 0, end: 2, from: 0, to: 90 },
      release: 1,
    }),
  );
  assert.deepEqual(names(plan), ["push", "release"]);
  const at = (t: number): number => plan.pose(t).travels.head!;
  const coast: number = at(2) - at(1.5);
  assert.ok(coast > 0, "it stops after the release");
  assert.ok(Math.abs(at(3) - at(2.5) - coast) <= 1e-6, "it does not coast steadily");
});
