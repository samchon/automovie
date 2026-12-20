import { AutoMovieCoreEntity } from "@automovie/core";
import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import { AutoMovieArchetypeSnake } from "@automovie/archetypes";

import type {
  IAutoMovieEntity,
  IAutoMovieMotionEntityPlan,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionSnake } from "./AutoMovieMotionSnake";
import { playMovement, playMovementRig } from "../../../internal/test/motions/entity/playMovement";
import { requireArchetypeFixture } from "../../../internal/test/requireArchetypeFixture";

/**
 * The stock snake's own joints play the serpentine wave: the wave bends its
 * hinges over time about the upright axis, keeps every link's length, and holds
 * its first and last poses outside its span.
 */
test("the serpentine pose undulates the stock snake archetype on its own hinges", (): void => {
  const snake = requireArchetypeFixture(AutoMovieArchetypeSnake.create());
  const length: number = snake.dimensions.length ?? Number.NaN;
  const count: number = AutoMovieArchetypeSnake.SEGMENTS;
  // The archetype states its body as equal links with hinges `segment1` on.
  const hinges: string[] = Array.from(
    { length: count - 1 },
    (_, i): string => `segment${i + 1}`,
  );
  const entity: IAutoMovieEntity = AutoMovieCoreEntity.fromModel(snake);
  const placement: IAutoMovieRigidTransform = {
    position: { x: 2, y: 0.5, z: -1 },
    rotation: AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(30),
  };
  const plan: IAutoMovieMotionEntityPlan = playMovementRig(
    AutoMovieMotionSnake.serpentinePose({
      links: Array.from({ length: count }, (): number => length / count),
      wavelength: length / 1.5,
      frequency: 1,
      winding: 40,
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
  const spacing = (points: readonly IAutoMovieVector3[]): number[] =>
    points
      .slice(1)
      .map((p, i): number =>
        Math.hypot(
          p.x - points[i]!.x,
          p.y - points[i]!.y,
          p.z - points[i]!.z,
        ),
      );

  const first: IAutoMovieVector3[] = joints(1);
  const later: IAutoMovieVector3[] = joints(1.25);
  // A quarter period on, the body has visibly moved.
  assert.ok(
    later.some(
      (p, i): boolean =>
        Math.hypot(p.x - first[i]!.x, p.z - first[i]!.z) > 0.01,
    ),
    "the hinges do not move with the wave",
  );
  for (const t of [1.25, 2.2, 3.9]) {
    const now: IAutoMovieVector3[] = joints(t);
    spacing(now).forEach((d: number, i: number): void => {
      assert.ok(
        Math.abs(d - spacing(first)[i]!) <= 1e-9,
        `link ${i + 1} stretches at ${t} s`,
      );
    });
    now.forEach((p: IAutoMovieVector3, i: number): void => {
      assert.ok(
        Math.abs(p.y - first[i]!.y) <= 1e-9,
        `${hinges[i]} leaves the horizontal at ${t} s`,
      );
    });
  }
  // The first and last poses hold outside the span.
  assert.deepEqual(plan.pose(0), plan.pose(1));
  assert.deepEqual(plan.pose(5), plan.pose(4));
});

/** An unrigged serpentine drives a lateral wave along its linked chain. */
test("serpentine moves a linked chain as a travelling serpenoid wave", (): void => {
  const moved = playMovement(
    AutoMovieMotionSnake.serpentine({
      links: [0.5, 0.5, 0.5],
      wavelength: 1.5,
      frequency: 1,
      winding: 40,
    }),
  );
  assert.ok(moved.success, moved.success ? undefined : JSON.stringify(moved.errors));
  assert.ok(moved.value.bodies.length >= 1);
  assert.ok(
    moved.value.bodies.some(
      (part) => JSON.stringify(part.pose(0).root) !== JSON.stringify(part.pose(0.25).root),
    ),
    "no link moves with the wave",
  );
});
