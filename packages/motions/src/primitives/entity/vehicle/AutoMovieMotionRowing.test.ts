import { AutoMovieArchetypeDoubleScull, AutoMovieArchetypeRowboat } from "@automovie/archetypes";
import type { IAutoMovieMotionEntityPlan } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionRowing } from "./AutoMovieMotionRowing";
import { type IMovementModel, movementModel, playMovementRig } from "../../../internal/test/motions/entity/playMovement";

/** A rowed boat follows its course and names each catch of its stroke. */
test("a rowboat is pulled along its course and names each catch", (): void => {
  const boat: IMovementModel = movementModel(AutoMovieArchetypeRowboat.create({ location: { file: "packages/motions/src/primitives/entity/vehicle/AutoMovieMotionRowing.test.ts", line: 11, column: 46 } }));
  const plan: IAutoMovieMotionEntityPlan = playMovementRig(
    AutoMovieMotionRowing.pull({
      model: boat.reference,
      trajectory: {
        kind: "timed",
        samples: [{ time: 0, x: 0, z: 0 }, { time: 10, x: 0, z: 10 }],
      },
      // An authored two-metre stroke with equal drive and recovery times.
      stroke: {
        stroke: 2,
        catch: 40,
        finish: 25,
        clearance: 0.08,
        slip: { catch: 5, finish: 5 },
        rhythm: { slope: 0, intercept: 0.5, minimum: 20, maximum: 40 },
      },
    }),
    boat,
  );
  assert.ok(
    plan.instants.some((instant) => instant.name === "catch1"),
    JSON.stringify(plan.instants),
  );
  const travelled: number = plan.pose(10).root.position.z - plan.pose(0).root.position.z;
  assert.ok(Math.abs(travelled - 10) <= 1e-6, `it travels ${travelled} m`);
});

/** A sculling shell slides its crew through the stroke and travels its course. */
test("a sculling shell carries its synchronized oars over the authored course", (): void => {
  const boat: IMovementModel = movementModel(AutoMovieArchetypeDoubleScull.create({ location: { file: "packages/motions/src/primitives/entity/vehicle/AutoMovieMotionRowing.test.ts", line: 41, column: 46 } }));
  const plan: IAutoMovieMotionEntityPlan = playMovementRig(
    AutoMovieMotionRowing.scull({
      model: boat.reference,
      trajectory: {
        start: { x: 0, z: 0, heading: 0 },
        time: 0,
        cruise: 3,
        startSpeed: 3,
        endSpeed: 3,
        legs: [{ kind: "straight", length: 30 }],
      },
      stroke: {
        stroke: 3,
        clearance: 0.12,
        // Holt et al. 2020, Table 1, and Kleshnev 1996, p. 321.
        catch: 62,
        finish: 43.5,
        slip: { catch: 7.7, finish: 14.1 },
        rhythm: { slope: 0.0084, intercept: 0.251, minimum: 26, maximum: 36.5 },
        slide: { driveEnd: 0.5, recoveryStart: 0.5 },
      },
    }),
    boat,
  );
  assert.ok(plan.instants.some((instant) => instant.name === "catch1"));
  const travelled: number = plan.pose(plan.end).root.position.z - plan.pose(0).root.position.z;
  assert.ok(Math.abs(travelled - 30) <= 1e-3, `it travels ${travelled} m`);
});
