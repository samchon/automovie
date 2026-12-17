import { AutoMovieArchetypeDoubleScull } from "@automovie/archetypes";
import {
  AutoMovieCoreEntity,
  AutoMovieCoreMath,
  AutoMovieCoreMotionTrajectoryPlanner,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type { IAutoMovieEntity } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionVehicle } from "./AutoMovieMotionVehicle";
import { requireArchetypeFixture } from "../../../internal/test/requireArchetypeFixture";

test("the double scull moves both seats on its stroke while the footplates remain fixed", (): void => {
  const model = requireArchetypeFixture(AutoMovieArchetypeDoubleScull.create());
  const entity: IAutoMovieEntity = AutoMovieCoreEntity.fromModel(model);
  const clearance: number = 0.1;
  const vehicle = requireArchetypeFixture(AutoMovieArchetypeDoubleScull.vehicle(model, {
    stroke: 2, driveEnd: 0.7, recoveryStart: 0.25, bladeClearance: clearance,
  }));
  const course = AutoMovieCoreMotionTrajectoryPlanner.plan({
    start: { x: 0, z: 0, heading: 0 },
    legs: [{ kind: "straight", length: 4 }],
    cruise: 1,
    startSpeed: 1,
    endSpeed: 1,
  });
  if (!course.success) assert.fail(course.errors[0]!.reason);
  const result = AutoMovieMotionVehicle.drive({ entity, vehicle, trajectory: course.value });
  if (!result.success) assert.fail(result.errors[0]!.reason);
  const plan = result.value;
  // At 30 strokes per minute Kleshnev's 0.84 r + 25.1 percent is 50.3% of 2 s.
  const extraction: number = 1.006;
  const recovery: number = 2 - extraction;
  assert.ok(plan.instants.some(({ name, time }) => name === "extract0" && Math.abs(time - extraction) < 1e-12));
  assert.ok(plan.instants.some(({ name, time }) => name === "catch1" && Math.abs(time - 2) < 1e-12));
  const prepared = AutoMovieCoreEntity.prepare(entity);
  const origin = prepared.pose(plan.pose(0));
  // Check the complete grips and shafts in both directions. The hands can
  // be apart even when the grip ends would pass through the opposite loom.
  const oars = vehicle.oars!;
  if (oars.touch !== undefined) assert.fail("the sculls have separate blade heights");
  const limit: number = oars.catch * oars.finish / (oars.catch + oars.finish);
  for (const crossover of [limit, -limit, Number.NaN]) {
    const stalled: ReturnType<typeof AutoMovieMotionVehicle.drive> = AutoMovieMotionVehicle.drive({
      entity, trajectory: course.value,
      vehicle: { ...vehicle, oars: {
        ...oars, lift: oars.lift.map((group) => ({ ...group, crossover })),
      } },
    });
    if (stalled.success) assert.fail("the sweep loses monotonicity");
    assert.equal(stalled.errors[0]!.path, "$input.vehicle.oars.lift[0].crossover");
  }
  const parallel = AutoMovieMotionVehicle.drive({
    entity, trajectory: course.value,
    vehicle: { ...vehicle, oars: {
      ...oars, lift: oars.lift.map((group) => ({ ...group, crossover: 0 })),
    } },
  });
  if (!parallel.success) assert.fail(parallel.errors[0]!.reason);
  for (const station of ["bow", "stroke"] as const) {
    const grips = (["Left", "Right"] as const).map((side) => {
      const id = `${station}${side}Handle` as const;
      const handle = model.affordance(id);
      const tip = `${station}${side}BladeTip` as const;
      return { id, tip, half: handle.length! / 2, radius: handle.aperture! / 2 };
    });
    for (let frame = 0; frame <= 192; ++frame) {
      const time = frame / 96;
      const sample = plan.pose(time);
      const reference = parallel.value.pose(time);
      const sites = prepared.pose(sample).sites;
      const original = prepared.pose(reference).sites;
      const [left, right] = grips.map(({ id, tip, half, radius }) => {
        const { position, rotation } = sites[id]!;
        const axis = AutoMovieCoreQuaternion.rotateVector(rotation, { x: 1, y: 0, z: 0 });
        assert.ok(Math.abs(sites[tip]!.position.y - original[tip]!.position.y) <= 1e-9);
        const neck = AutoMovieCoreVector3.addScaled(position, axis, -half);
        const blade = AutoMovieCoreVector3.addScaled(sites[tip]!.position, axis, 0.44);
        return [
          { start: neck, end: AutoMovieCoreVector3.addScaled(position, axis, half), radius },
          { start: neck, end: blade, radius: 0.019 },
        ];
      });
      assert.ok(left && right);
      for (const a of left)
        for (const b of right) {
          const separation = AutoMovieCoreMath.segmentSegmentDistance(a.start, a.end, b.start, b.end);
          assert.ok(separation >= a.radius + b.radius,
            `${station} oar axes separated by ${separation} m at ${time} s`);
        }
      const upper = `${station}LeftSweep` as const;
      const lower = `${station}RightSweep` as const;
      const mean = reference.travels[upper]!;
      assert.ok(Math.abs(sample.travels[upper]! + sample.travels[lower]! - 2 * mean) <= 1e-9);
      if (Math.abs(mean) < 2) {
        const high = sites[`${station}LeftHandle`]!.position;
        const low = sites[`${station}RightHandle`]!.position;
        assert.ok(high.y > low.y && high.z < low.z);
      }
    }
  }
  for (const [time, extension] of [[0.35 * extraction, 0.24], [0.7 * extraction, 0.48], [extraction + 0.25 * recovery, 0.48], [extraction + 0.625 * recovery, 0.24], [2, 0]] as const) {
    const sample = plan.pose(time);
    const posed = prepared.pose(sample);
    for (const station of ["bow", "stroke"] as const) {
      const slide = `${station}Slide` as const;
      assert.ok(Math.abs(posed.links[slide]!.position.z - origin.links[slide]!.position.z - time - extension) <= 1e-9);
      const foot = `${station}LeftFoot` as const;
      assert.ok(Math.abs(posed.sites[foot]!.position.z - origin.sites[foot]!.position.z - time) <= 1e-9);
    }
  }
  for (const side of ["Left", "Right"] as const) {
    const site = `bow${side}BladeTip` as const;
    const blade = (time: number) => prepared.pose(plan.pose(time)).sites[site]!;
    const halfHeight = (tip: ReturnType<typeof blade>): number =>
      0.11 * Math.abs(AutoMovieCoreQuaternion.rotateVector(tip.rotation, { x: 0, y: 0, z: 1 }).y) +
      0.006 * Math.abs(AutoMovieCoreQuaternion.rotateVector(tip.rotation, { x: 1, y: 0, z: 0 }).y);
    const atCatch = blade(0);
    assert.ok(Math.abs(atCatch.position.y - halfHeight(atCatch)) <= 1e-9);
    const working = blade(extraction / 2);
    const loom = AutoMovieCoreQuaternion.rotateVector(working.rotation, { x: 0, y: 1, z: 0 });
    assert.ok(Math.abs(working.position.y - 0.44 * loom.y + halfHeight(working)) <= 1e-9);
    const recovered = blade(extraction + recovery / 2);
    assert.ok(halfHeight(recovered) <= 0.006 + 1e-9);
    assert.ok(Math.abs(recovered.position.y - halfHeight(recovered) - clearance) <= 1e-9);
    for (let index = 0; index <= 96; ++index) {
      const tip = blade(extraction + recovery * index / 96);
      const gap = tip.position.y - halfHeight(tip);
      assert.ok(gap >= -1e-9 && gap <= clearance + 1e-9, `${side} blade gap ${gap}`);
    }
  }
});
