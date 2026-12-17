import {
  AutoMovieArchetypeCart,
  AutoMovieArchetypeOx,
  AutoMovieArchetypeQuadruped,
  AutoMovieArchetypeQuadrupedEntity,
} from "@automovie/archetypes";
import { nclose, vclose } from "@automovie/config";
import {
  AutoMovieCoreEntity,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreMotionTrajectoryPlanner,
  AutoMovieCoreQuaternion,
  AutoMovieCoreRigidTransform,
} from "@automovie/core";
import type { IAutoMovieMotionTrajectory } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { requireArchetypeFixture } from "../../../internal/test/requireArchetypeFixture";
import { AutoMovieMotionAnimalDraft } from "./AutoMovieMotionAnimalDraft";

/**
 * Pose a yoked ox and its cart on the ox's placed route.
 */
test("a draft cart uses the animal's posed hitch and film span", () => {
  const ox = requireArchetypeFixture(AutoMovieArchetypeOx.create({
    ...AutoMovieArchetypeOx.REFERENCE,
    equipment: {
      yoke: {
        width: 0.9, radius: 0.03, neckAt: 0.22, clearance: 0.012,
        hook: { radius: 0.01, opening: 0.06, depth: 0.05 },
      },
    },
  }, 73));
  const entity = AutoMovieArchetypeQuadrupedEntity.of(ox);
  const rest = AutoMovieCoreEntity.prepare(entity).pose({
    root: {
      position: { x: 0, y: 0, z: 0 },
      rotation: AutoMovieCoreQuaternion.identity(),
    },
    links: {},
    travels: {},
  });
  function course(speed: number): IAutoMovieMotionTrajectory.IPlan {
    const route: IAutoMovieMotionTrajectory.IResult = AutoMovieCoreMotionTrajectoryPlanner.plan({
      start: { x: 0, z: 0, heading: 0 },
      legs: [{ kind: "straight", length: 4 }],
      cruise: speed,
      startSpeed: speed,
      endSpeed: speed,
    });
    if (!route.success) assert.fail(route.errors[0]!.reason);
    return route.value;
  }
  const cart = requireArchetypeFixture(AutoMovieArchetypeCart.create({ kind: "cart" }, 73));
  const tow = {
    entity: AutoMovieCoreEntity.fromModel(cart),
    vehicle: requireArchetypeFixture(AutoMovieArchetypeCart.towed(cart)),
    site: "hitch",
  };
  const animal = {
    entity,
    table: AutoMovieArchetypeQuadruped.species(ox).table,
    body: {
      withers: ox.dimensions.withersHeight!,
      hip: rest.links.leftHindFemur.position.y,
      mass: ox.properties.mass,
    },
    seed: "draft",
    // Catavitello et al. (2018), eLife 7:e38190, Table 1. The stock
    // ox has a single absolute walk point, independent of its height.
    trajectory: course(0.71),
  };
  const result = AutoMovieMotionAnimalDraft.prepare({
    animal: { ...animal, neck: "neck", tail: "tail" },
    cart: tow,
  });
  const fast: typeof result = AutoMovieMotionAnimalDraft.prepare({
    animal: { ...animal, trajectory: course(0.9), neck: "neck", tail: "tail" },
    cart: tow,
  });
  assert.equal(fast.success, false);
  assert.equal(fast.value, null);
  assert.equal(fast.errors.length, 1);
  assert.equal(fast.errors[0]!.domain, "motion");
  assert.equal(fast.errors[0]!.axis, "trajectory.speed");
  assert.equal(fast.errors[0]!.value, 0.9);
  assert.deepEqual(fast.errors[0]!.feasible, {
    kind: "range", minimum: 0.71, maximum: 0.71, unit: "m/s",
  });
  // A refused move still owes the independently requested hitch check.
  const both: typeof result = AutoMovieMotionAnimalDraft.prepare({
    animal: { ...animal, trajectory: course(0.9), neck: "neck", tail: "tail" },
    cart: { ...tow, site: "missing" },
  });
  assert.equal(both.success, false);
  assert.equal(both.value, null);
  assert.equal(both.errors.length, 2);
  assert.deepEqual(both.errors[0], fast.errors[0]);
  assert.equal(both.errors[1]!.path, "$input.cart.site");
  if (!result.success) assert.fail(result.errors.map(({ reason }) => reason).join("\n"));
  const { animal: { plan }, cart: drawn } = result.value;
  assert.ok(nclose(plan.end - plan.start, 4 / 0.71));
  assert.ok(nclose(drawn.start, plan.start));
  assert.ok(nclose(drawn.end, plan.end));
  const hitch = AutoMovieCoreEntity.prepareReader(plan).site("hitch");
  for (const time of [plan.start, (plan.start + plan.end) / 2, plan.end]) {
    const coupling = AutoMovieCoreRigidTransform.preparePoint(
      drawn.pose(time).root,
    )(tow.vehicle.coupling);
    assert.ok(vclose(coupling, hitch(time).position, AutoMovieCoreFilmTolerance.SITE));
  }
  const absent = AutoMovieMotionAnimalDraft.prepare({
    animal: { ...animal, neck: "neck", tail: "tail" },
    cart: { ...tow, site: "missing" },
  });
  assert.equal(absent.success, false);
  assert.ok(absent.errors.some(({ path }) => path === "$input.cart.site"));
  assert.ok(absent.value !== null);
  assert.equal(absent.value.cart, null);
  const midpoint = (plan.start + plan.end) / 2;
  assert.deepEqual(absent.value.animal.plan.pose(midpoint).root, plan.pose(midpoint).root);
});
