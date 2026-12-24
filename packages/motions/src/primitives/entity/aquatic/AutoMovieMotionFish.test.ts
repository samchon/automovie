import { AutoMovieArchetypeFish } from "@automovie/archetypes";

import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionFish } from "./AutoMovieMotionFish";
import {
  type IMovementModel,
  movementDimensions,
  movementModel,
  playMovement,
  playMovementRig,
} from "../../../internal/test/motions/entity/playMovement";

/**
 * The stock fish's own joints play the body-and-tail wave: the hinges swing
 * over time about the upright axis, none past the archetype's 45 degree bend,
 * and the first and last poses hold outside the wave's span.
 */
for (const [size, frequency] of [[1, 3], [2.4, 1]] as const) test(`the body-and-tail pose swims a fish ${size} times the stock one on its own hinges`, (): void => {
  const model: IMovementModel = movementModel(AutoMovieArchetypeFish.create({ ...grown(size), location: here() }));
  const length: number | undefined = movementDimensions(model).length;
  assert.ok(length !== undefined);
  const count: number = AutoMovieArchetypeFish.SEGMENTS;
  const hinges: string[] = Array.from(
    { length: count - 1 },
    (_, i): string => `segment${i + 1}`,
  );

  const placement: IAutoMovieRigidTransform = {
    position: { x: 2, y: 0.5, z: -1 },
    rotation: { x: 0, y: Math.sin(Math.PI / 12), z: 0, w: Math.cos(Math.PI / 12) },
  };
  // The law asks for the rig's own link lengths at rest: the snout to the
  // first hinge, hinge to hinge, and the last hinge to the tail's tip.
  const rest: ReturnType<typeof playMovementRig> = playMovementRig(
    {
      type: "entity",
      model: model.reference,
      course: {
        type: "placement",
        placement: {
          position: { x: 0, y: 0, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        },
      },
    },
    model,
  );
  const ends: number[] = [
    0,
    ...hinges.map((hinge: string): number => -rest.frame("link", hinge, 0)!.position.z),
    length,
  ];
  const plan: ReturnType<typeof playMovementRig> = playMovementRig(
    AutoMovieMotionFish.bodyTailPose({
      links: ends.slice(1).map((end: number, i: number) => end - ends[i]!),
      wavelength: length,
      frequency,
      // Subcarangiform: nothing at the head, growing toward the tail.
      amplitudes: Array.from(
        { length: count + 1 },
        (_, i): number => {
          const share: number = ends[i]! / length;
          return 0.1 * length * share * share;
        },
      ),
      model: model.reference,
      hinges,
      placement,
      start: 1,
      end: 4,
    }),
    model,
  );
  const bound = playMovementRig(
    AutoMovieMotionFish.bodyTailPose({
      model: model.reference, hinges, placement, start: 1, end: 4,
      length: "length", wavelengthRatio: 1, frequency, tailRatio: 0.1,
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

/** The stock fish's shape, so many times its size: a specimen states its own mass. */
function grown(size: number) {
  return {
    ...(size === 1 ? {} : { sizes: "specimen", mass: 0.35 * size ** 3 } as const),
    length: 0.3175 * size,
    peduncle: 0.269875 * size,
    sections: ([
      [0.012, 0.022], [0.025, 0.046], [0.038, 0.07], [0.034, 0.062], [0.027, 0.049], [0.019, 0.037], [0.014, 0.025],
    ] as const).map(([width, depth]) => ({ width: width * size, depth: depth * size })),
    caudalSpread: 0.076 * size,
    dorsalHeight: 0.025 * size,
    pectoralLength: 0.025 * size,
    finThickness: 0.002 * size,
  } as const;
}

/** Links that are not the fish's own play a wave no fish of this size has. */
test("a pose with links of another length than the fish's own is refused", (): void => {
  const model: IMovementModel = movementModel(AutoMovieArchetypeFish.create({ ...grown(1), location: here() }));
  const count: number = AutoMovieArchetypeFish.SEGMENTS;
  const swum = (links: number, length: number) => playMovement(AutoMovieMotionFish.bodyTailPose({
    links: Array.from({ length: links }, (): number => length / links), wavelength: length, frequency: 2,
    amplitudes: Array.from({ length: links + 1 }, (_, i): number => 0.05 * length * i / links),
    model: model.reference, hinges: Array.from({ length: count - 1 }, (_, i): string => `segment${i + 1}`),
    placement: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } }, start: 0, end: 1,
  }), model);
  assert.equal(swum(count + 2, grown(1).length).success, false);
  // Red until the compiler compares the lengths with the model's chain.
  assert.equal(swum(count, grown(3).length).success, false, "a wave of a body three times as long plays");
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
  assert.equal(moved.value.bodies.length, 3);
  // Each link swings further than the one before it, and all repeat at 2 Hz.
  const swings: number[] = moved.value.bodies.map((part) =>
    Math.max(...Array.from({ length: 41 }, (_, i) => Math.abs(part.pose(i / 80).root.position.x))));
  assert.ok(swings[0]! < swings[1]! && swings[1]! < swings[2]! && swings[2]! <= 0.2 + 1e-6, `${swings}`);
  for (const part of moved.value.bodies)
    for (const t of [0.1, 0.2, 0.35])
      assert.ok(Math.abs(part.pose(t).root.position.x - part.pose(t + 0.5).root.position.x) <= 1e-9, `not 2 Hz at ${t} s`);
});
