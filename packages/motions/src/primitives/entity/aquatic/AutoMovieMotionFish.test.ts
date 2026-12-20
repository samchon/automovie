import { AutoMovieCoreEntity } from "@automovie/core";
import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import { AutoMovieArchetypeFish } from "@automovie/archetypes";

import type {
  IAutoMovieEntity,
  IAutoMovieMotionEntityPlan,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionFish } from "./AutoMovieMotionFish";
import { playMovement, playMovementRig } from "../../../internal/test/motions/entity/playMovement";
import { requireArchetypeFixture } from "../../../internal/test/requireArchetypeFixture";

/**
 * The stock fish's own joints play the body-and-tail wave: the hinges swing
 * over time about the upright axis, none past the archetype's 45 degree bend,
 * and the first and last poses hold outside the wave's span.
 */
test("the body-and-tail pose swims the stock fish archetype on its own hinges", (): void => {
  const fish = requireArchetypeFixture(AutoMovieArchetypeFish.create());
  const length: number = fish.dimensions.length ?? Number.NaN;
  const count: number = AutoMovieArchetypeFish.SEGMENTS;
  const hinges: string[] = Array.from(
    { length: count - 1 },
    (_, i): string => `segment${i + 1}`,
  );
  const entity: IAutoMovieEntity = AutoMovieCoreEntity.fromModel(fish);
  const placement: IAutoMovieRigidTransform = {
    position: { x: 2, y: 0.5, z: -1 },
    rotation: AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(30),
  };
  // The law asks for the rig's own link lengths at rest: the snout to the
  // first hinge, hinge to hinge, and the last hinge to the tail's tip.
  const rest = AutoMovieCoreEntity.prepare(entity).pose({
    root: {
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
    links: {},
    travels: {},
  }).links;
  const ends: number[] = [
    0,
    ...hinges.map((hinge: string): number => -rest[hinge]!.position.z),
    length,
  ];
  const plan: IAutoMovieMotionEntityPlan = playMovementRig(
    AutoMovieMotionFish.bodyTailPose({
      links: ends.slice(1).map((end: number, i: number) => end - ends[i]!),
      wavelength: length,
      frequency: 3,
      // Subcarangiform: nothing at the head, growing toward the tail.
      amplitudes: Array.from(
        { length: count + 1 },
        (_, i): number => 0.1 * length * (i / count) ** 2,
      ),
      entity,
      hinges,
      placement,
      start: 1,
      end: 4,
    }),
  );
  const prepared = AutoMovieCoreEntity.prepare(entity);
  const joints = (t: number): IAutoMovieVector3[] => {
    const links = prepared.pose(plan.pose(t)).links;
    return hinges.map((hinge: string) => links[hinge]!.position);
  };
  const first: IAutoMovieVector3[] = joints(1);
  let swung: boolean = false;
  for (const t of [1.1, 2.45, 3.7]) {
    for (const hinge of hinges) {
      const travel: number = plan.pose(t).travels[hinge] ?? 0;
      assert.ok(Math.abs(travel) <= 45, `${hinge} at ${t} s: ${travel}`);
      if (Math.abs(travel) > 1) swung = true;
    }
    joints(t).forEach((p: IAutoMovieVector3, i: number): void => {
      assert.ok(
        Math.abs(p.y - first[i]!.y) <= 1e-9,
        `${hinges[i]} leaves the horizontal at ${t} s`,
      );
    });
  }
  assert.ok(swung, "no hinge swings with the wave");
  assert.deepEqual(plan.pose(0), plan.pose(1));
  assert.deepEqual(plan.pose(5), plan.pose(4));
});

/** An unrigged body-and-tail drives a lateral wave that grows toward the tail. */
test("bodyTail swims a linked chain as a transverse wave", (): void => {
  const moved = playMovement(
    AutoMovieMotionFish.bodyTail({
      links: [0.5, 0.5, 0.5],
      amplitudes: [0, 0.1, 0.15, 0.2],
      wavelength: 1.5,
      frequency: 2,
    }),
  );
  assert.ok(moved.success, moved.success ? undefined : JSON.stringify(moved.errors));
  assert.ok(moved.value.bodies.length >= 1);
  assert.ok(
    moved.value.bodies.some(
      (part) => JSON.stringify(part.pose(0).root) !== JSON.stringify(part.pose(0.125).root),
    ),
    "no link moves with the wave",
  );
});
