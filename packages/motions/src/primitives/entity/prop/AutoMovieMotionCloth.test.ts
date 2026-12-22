import type {
  IAutoMovieEntity,
  IAutoMovieIndexedSoftCloth,
  IAutoMovieMotionMoved,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import {
  AutoMovieMotionCloth,
  AutoMovieMotionGarmentClosures,
  AutoMovieMotionGarmentDressing,
  AutoMovieMotionGarmentPose,
} from "../../../index";
import { heldPose, humanPerformer, motionSession } from "../../../internal/test/motions/humanPerformance";
import {
  type IMovementModel,
  movementModel,
  playMovement,
  playPlacedMovement,
} from "../../../internal/test/motions/entity/playMovement";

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

test("garment follow, closure and dressing execute through the public compiler and refuse missing participants", (): void => {
  const compiler = motionSession();
  const location = {
    file: "packages/motions/src/primitives/entity/prop/AutoMovieMotionCloth.test.ts",
    line: 160,
    column: 3,
  };
  const followedPatch: IAutoMovieIndexedSoftCloth = {
    ...PATCH,
    anchors: [{
      id: "corner",
      particle: 0,
      position: null,
      binding: { kind: "node", node: "actor", offset: { x: 0, y: 1, z: 0 } },
    }],
  };
  const perf = compiler.motion.author.prepare({
    type: "performance",
    id: "garment-sdk",
    location,
    performers: [
      humanPerformer(location, "actor", [heldPose("stand", 0.75)], {
        position: { x: 0.4, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      }),
    ],
  });
  if (!perf.success) assert.fail(JSON.stringify(perf.errors));

  const followed = playPlacedMovement(
    AutoMovieMotionGarmentPose.follow({ cloth: followedPatch, wearer: "actor" }),
    { performance: perf.value },
  );
  if (!followed.success) assert.fail(JSON.stringify(followed.errors));
  const atMid = followed.value.cloth!(0.5);
  assert.ok(Math.abs(atMid.positions[0]! - 0.4) < 1e-6);

  const missingWearer = playPlacedMovement(
    AutoMovieMotionGarmentPose.follow({ cloth: followedPatch, wearer: "missing" }),
    { performance: perf.value },
  );
  assert.equal(missingWearer.success, false);
  assert.ok(missingWearer.errors.length > 0);

  const topology = {
    flat: [0, 1].flatMap(() => [{ x: 0, y: 0 }, { x: 2, y: 0 }, { x: 2, y: 2 }, { x: 0, y: 2 }]),
    panels: ["L", "L", "L", "L", "R", "R", "R", "R"],
    particles: [0, 1, 2, 3, 4, 5, 6, 7],
    masses: [1, 1, 1, 1, 1, 1, 1, 1],
    indices: [0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7],
    seams: [],
    rims: ["left", "right"].map((side, i) => ({
      particles: [0, 1, 2, 3].map((j) => 4 * i + j),
      names: new Array<string>(4).fill(side + ".cuff"),
    })),
  };

  const closureRefused = playPlacedMovement(
    AutoMovieMotionGarmentClosures.prepare({
      topology,
      garment: "missing-coat",
      performer: "actor",
      sites: [{ id: "button", left: { panel: "L", point: { x: 2, y: 0 } }, right: { panel: "R", point: { x: 0, y: 0 } } }],
      mechanism: { type: "buttons", radius: 0.008 },
      strokes: [{ type: "button", start: 0, end: 0.5, grip: "left", brace: "right", id: "button", close: true, aperture: 0.009 }],
    }),
    { performance: perf.value },
  );
  assert.equal(closureRefused.success, false);
  assert.ok(closureRefused.errors.length > 0);

  const dressingRefused = playPlacedMovement(
    AutoMovieMotionGarmentDressing.prepare({
      topology,
      item: "missing-coat",
      garment: "shirt",
      supports: [{
        owner: "hanger",
        particle: 0,
        start: 0,
        end: 0.5,
        anchor: { type: "site", entity: "rack", site: "hook" },
      }],
      passages: [{ limb: "rightHand", opening: "right.cuff", direction: "enter", start: 0, time: 0.25, end: 0.5 }],
    }),
    { performance: perf.value },
  );
  assert.equal(dressingRefused.success, false);
  assert.ok(dressingRefused.errors.length > 0);
});

