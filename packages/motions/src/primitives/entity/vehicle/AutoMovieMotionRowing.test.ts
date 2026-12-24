import { AutoMovieArchetypeDoubleScull, AutoMovieArchetypeRowboat } from "@automovie/archetypes";
import type { IAutoMovieMotionEntityPlan } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionRowing } from "./AutoMovieMotionRowing";
import { type IMovementModel, movementModel, playMovement, playMovementRig } from "../../../internal/test/motions/entity/playMovement";

/** A rowed boat follows its course and names each catch of its stroke. */
test("a rowboat is pulled along its course and names each catch", (): void => {
  const boat: IMovementModel = movementModel(AutoMovieArchetypeRowboat.create({ model: "thamesSkiff", location: here() }));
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
  const boat: IMovementModel = movementModel(AutoMovieArchetypeDoubleScull.create({ location: here() }));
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
  const cycle = plan.cycles.find(({ name }) => name === "stroke");
  assert.ok(cycle);
  for (const { time, name } of plan.instants.filter(({ name }) => name.startsWith("catch"))) {
    assert.equal(cycle.phase(time), 0);
    assert.equal("catch" + cycle.count(time), name);
  }
  // Include both sides of the seat stops and the feathered recovery.
  for (const time of [2.5576, 2.5576 - Number.EPSILON * 2, 2.75, 2.2, 2, 0]) {
    const { travels } = plan.pose(time);
    for (const id of ["bow", "stroke"]) {
      assert.ok(travels[id + "Slide"]! >= 0 && travels[id + "Slide"]! <= 0.48);
      for (const side of ["Left", "Right"]) {
        const handle = id + side;
        assert.ok(Math.abs(travels[handle + "Sweep"]!) <= 60);
        assert.ok(travels[handle + "Dip"]! >= -20 && travels[handle + "Dip"]! <= 15);
        assert.equal(travels[handle + "Feather"], time === 2.75 ? 90 : 0);
      }
    }
  }
  const travelled: number = plan.pose(plan.end).root.position.z - plan.pose(0).root.position.z;
  assert.ok(Math.abs(travelled - 30) <= 1e-3, `it travels ${travelled} m`);
});

/** A longer stroke takes fewer catches over the same way, and the oars come back once in each. */
test("a boat is rowed by its own stroke and refuses one of no length", (): void => {
  const skiff: IMovementModel = movementModel(AutoMovieArchetypeRowboat.create({ model: "thamesSkiff", location: here() }));
  const shell: IMovementModel = movementModel(AutoMovieArchetypeDoubleScull.create({ location: here() }));
  const pull = (stroke: number) => AutoMovieMotionRowing.pull({
    model: skiff.reference,
    trajectory: { kind: "timed", samples: [{ time: 0, x: 0, z: 0 }, { time: 10, x: 10, z: 0 }] },
    stroke: {
      stroke, catch: 40, finish: 25, clearance: 0.08, slip: { catch: 5, finish: 5 },
      rhythm: { slope: 0, intercept: 0.5, minimum: 20, maximum: 40 },
    },
  });
  const scull = (stroke: number) => AutoMovieMotionRowing.scull({
    model: shell.reference,
    trajectory: { start: { x: 0, z: 0, heading: 90 }, time: 0, cruise: 4, startSpeed: 4, endSpeed: 4, legs: [{ kind: "straight", length: 40 }] },
    stroke: {
      stroke, clearance: 0.12, catch: 62, finish: 43.5, slip: { catch: 7.7, finish: 14.1 },
      rhythm: { slope: 0.0084, intercept: 0.251, minimum: 20, maximum: 40 }, slide: { driveEnd: 0.5, recoveryStart: 0.5 },
    },
  });
  for (const { boat, rowed, speed, strokes } of [
    { boat: skiff, rowed: pull, speed: 1, strokes: [2, 2.5] },
    { boat: shell, rowed: scull, speed: 4, strokes: [8, 10] },
  ])
    for (const stroke of strokes) {
      const plan = playMovementRig(rowed(stroke), boat);
      const catches: readonly number[] = plan.instants.filter(({ name }) => /^catch\d+$/.test(name)).map(({ time }) => time);
      // Both keep an even speed, so one catch follows another after the seconds of a stroke.
      const seconds: number = stroke / speed;
      assert.ok(catches.length >= 3, `${catches}`);
      catches.slice(1).forEach((time, i) => assert.ok(Math.abs(time - catches[i]! - seconds) <= 1e-6, `${catches}`));
      const { x, z } = plan.pose(plan.end).root.position;
      assert.ok(x > 9 && Math.abs(z) <= 1e-6, `it ends at (${x}, ${z})`);
      const oars = (time: number): readonly number[] => Object.values<number | undefined>(plan.pose(time).travels).map((angle) => angle ?? 0);
      const farthest = (a: number, b: number): number => Math.max(...oars(a).map((angle, i) => Math.abs(angle - oars(b)[i]!)));
      const from: number = catches[1]!;
      assert.ok(farthest(from, from + seconds / 2) > 20, "the oars do not swing");
      assert.ok(farthest(from, from + seconds) <= 1e-4, "the oars are not back for the next catch");
    }
  assert.equal(playMovement(pull(-2), skiff).success, false);
  assert.equal(playMovement(scull(-8), shell).success, false);
});
