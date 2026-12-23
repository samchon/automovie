import { AutoMovieArchetypeSnake } from "@automovie/archetypes";

import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionSnake } from "./AutoMovieMotionSnake";
import {
  type IMovementModel,
  movementDimensions,
  movementModel,
  playMovement,
  playMovementRig,
} from "../../../internal/test/motions/entity/playMovement";

/**
 * The stock snake's own joints play the serpentine wave: the wave bends its
 * hinges over time about the upright axis, keeps every link's length, and holds
 * its first and last poses outside its span.
 */
const SNAKE_INPUT = {
  length: 0.99,
  mass: 0.45,
  headRadius: 0.012,
  radii: [
    0.009, 0.01, 0.011, 0.012, 0.013, 0.013, 0.013,
    0.013, 0.013, 0.013, 0.013, 0.008, 0.002,
  ],
} as const;

test("the serpentine pose undulates the stock snake archetype on its own hinges", (): void => {
  const model: IMovementModel = movementModel(AutoMovieArchetypeSnake.create({ ...SNAKE_INPUT, location: here() }));
  const length: number | undefined = movementDimensions(model).length;
  assert.ok(length !== undefined);
  const count: number = AutoMovieArchetypeSnake.SEGMENTS;
  // The archetype states its body as equal links with hinges `segment1` on.
  const hinges: string[] = Array.from(
    { length: count - 1 },
    (_, i): string => `segment${i + 1}`,
  );

  const placement: IAutoMovieRigidTransform = {
    position: { x: 2, y: 0.5, z: -1 },
    rotation: { x: 0, y: Math.sin(Math.PI / 12), z: 0, w: Math.cos(Math.PI / 12) },
  };
  const plan: ReturnType<typeof playMovementRig> = playMovementRig(
    AutoMovieMotionSnake.serpentinePose({
      links: Array.from({ length: count }, (): number => length / count),
      wavelength: length / 1.5,
      frequency: 1,
      winding: 40,
      model: model.reference,
      hinges,
      placement,
      start: 1,
      end: 4,
    }),
    model,
  );
  const bound = playMovementRig(
    AutoMovieMotionSnake.serpentinePose({
      model: model.reference, hinges, placement, start: 1, end: 4,
      length: "length", wavelengthRatio: 1 / 1.5, frequency: 1, winding: 40,
    }),
    model,
  );
  for (const t of [1, 1.1, 2.45, 3.7, 4])
    for (const hinge of hinges) {
      const angle = bound.pose(t).travels[hinge];
      assert.ok(angle !== undefined && Number.isFinite(angle));
      assert.ok(Math.abs(angle - plan.pose(t).travels[hinge]!) < 1e-9);
    }
  const joints = (t: number): IAutoMovieVector3[] =>
    hinges.map((hinge: string) => plan.frame("link", hinge, t)!.position);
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
  assert.equal(moved.value.bodies.length, 3);
  // The curve winds to one side and half a period later to the other.
  const x = (part: number, time: number): number => moved.value.bodies[part]!.pose(time).root.position.x;
  const widest: number = Math.max(...Array.from({ length: 41 }, (_, i) => Math.abs(x(2, i / 40))));
  assert.ok(widest > 0.05, `the tail winds ${widest} m aside`);
  for (const part of [0, 1, 2])
    for (const t of [0.1, 0.3, 0.45]) {
      assert.ok(Math.abs(x(part, t) + x(part, t + 0.5)) <= 1e-6, `link ${part} at ${t} s is not mirrored`);
      assert.ok(Math.abs(x(part, t) - x(part, t + 1)) <= 1e-9, `link ${part} at ${t} s is not 1 Hz`);
    }
});
