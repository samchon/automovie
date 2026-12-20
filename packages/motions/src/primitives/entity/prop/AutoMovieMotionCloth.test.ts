import type {
  IAutoMovieEntity,
  IAutoMovieIndexedSoftCloth,
  IAutoMovieMotionMoved,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionCloth } from "./AutoMovieMotionCloth";
import {
  type IMovementModel,
  movementModel,
  playMovement,
} from "../../../internal/test/motions/entity/playMovement";

import { AutoMovieMotionGarmentPose } from "./AutoMovieMotionGarmentPose";
import { AutoMovieMotionGarmentClosures } from "./AutoMovieMotionGarmentClosures";
import { AutoMovieMotionGarmentDressing } from "./AutoMovieMotionGarmentDressing";

/** A triangle of cloth, one corner free and two pinned. */
const PATCH: IAutoMovieIndexedSoftCloth = {
  type: "indexed-cloth",
  version: 1,
  units: "meter",
  id: "pinned-patch",
  rest: [0, 0, 0, 1, 0, 0, 1, 0, 1],
  indices: [0, 1, 2],
  mass: [2, 1, 1],
  solver: {
    fixedStepDuration: 1 / 4,
    gravity: { x: 0, y: 0, z: 0 },
    drag: 0,
    iterations: 4,
    stretchCompliance: 1 / 64,
    referenceSpeed: 1,
    maxSteps: 3,
  },
  anchors: [],
  states: [],
  colliders: [],
  wind: null,
  selfCollision: false,
  contact: null,
};

/** A capsule on a fixed root, standing upright. */
const PROP: IAutoMovieEntity<"root"> = {
  id: "capsule-prop",
  profile: null,
  rig: {
    id: "fixed-capsule",
    bones: [
      {
        bone: "root",
        parent: null,
        rest: {
          translation: { x: 0, y: 0, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
          scale: { x: 1, y: 1, z: 1 },
        },
        joint: { type: "fixed" },
      },
    ],
  },
  bodies: [
    {
      link: "root",
      body: { mass: 2, centerOfMass: null },
      shapes: [
        {
          id: "capsule",
          kind: "capsule",
          material: "smooth",
          radius: 1 / 4,
          halfLength: 1 / 2,
          transform: {
            position: { x: 0, y: 0, z: 0 },
            rotation: { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 },
          },
        },
      ],
      parts: [],
    },
  ],
  sites: [],
  slots: [],
  effectors: [],
};

/**
 * A capsule sliding into the free corner of a pinned patch pushes the corner
 * away and is slowed by it.
 */
test("a capsule runs into a pinned patch, moves it and is slowed", (): void => {
  const identity = { x: 0, y: 0, z: 0, w: 1 } as const;
  const pins = [
    { particle: 1, target: { type: "world" as const, transform: { position: { x: 1, y: 0, z: 0 }, rotation: identity } } },
    { particle: 2, target: { type: "world" as const, transform: { position: { x: 1, y: 0, z: 1 }, rotation: identity } } },
  ];
  const prop: IMovementModel = movementModel(PROP);
  const moved: ReturnType<typeof playMovement> = playMovement(
    AutoMovieMotionCloth.capsuleExchange({
      domain: PATCH,
      start: 0,
      pins,
      prop: prop.reference,
      from: {
        position: { x: -0.5, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
      velocity: { x: 0.75, y: 0, z: 0 },
    }),
    prop,
  );
  if (!moved.success) assert.fail(JSON.stringify(moved.errors));
  const value: IAutoMovieMotionMoved = moved.value;
  const corner: number = value.cloth!(0.75).positions[0]!;
  assert.ok(corner > 0, `the free corner stays at x = ${corner}`);
  const free: number = -0.5 + 0.75 * 0.75;
  const reached: number = value.bodies[0]!.pose(0.75).root.position.x;
  assert.ok(reached < free, `the capsule reaches ${reached}, as if nothing`);
});
test("cloth declarations keep a shared cut and the authored crossing and closure times", () => {
  const follow = AutoMovieMotionGarmentPose.follow({ cloth: PATCH, wearer: "actor" });
  assert.equal(follow.type, "clothFollow");
  assert.equal(follow.cloth, PATCH);
  const topology = {
    type: "layer", layer: "coat",
    dressing: {
      type: "reference", target: "dressing", id: "costume",
      location: { file: "packages/motions/src/primitives/entity/prop/AutoMovieMotionCloth.test.ts", line: 128, column: 5 },
    },
  } as const;
  const closure = AutoMovieMotionGarmentClosures.prepare({
    topology, garment: "coat", performer: "actor", sites: ["base", "top"],
    mechanism: { type: "zipper", width: 0.01 },
    strokes: [{ type: "zip", grip: "right", brace: "left", start: 2, end: 3, travel: 1 }],
  });
  const dressing = AutoMovieMotionGarmentDressing.prepare({
    topology, item: "coat", garment: "shirt",
    supports: [{
      owner: "hanger", particle: 0, start: 0, end: 5,
      anchor: { type: "site", entity: "rack", site: "hook" },
    }],
    passages: [
      { limb: "rightHand", opening: "cuff", direction: "enter", start: 0, time: 1, end: 2 },
      { limb: "rightHand", opening: "cuff", direction: "remove", start: 3, time: 4, end: 5 },
    ],
  });
  assert.equal(closure.topology, dressing.topology);
  assert.equal(closure.type, "clothClosure");
  assert.equal(dressing.type, "clothDressing");
  assert.equal(dressing.passages[0]!.end, closure.strokes[0]!.start);
  assert.equal(dressing.passages[1]!.start, closure.strokes[0]!.end);
});

