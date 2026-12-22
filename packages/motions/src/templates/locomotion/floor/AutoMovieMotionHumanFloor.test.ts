import { AutoMovieArchetypeBed } from "@automovie/archetypes";
import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionPerformance,
  IAutoMoviePerformanceReader,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { onTestFinished, test } from "vitest";

import { analyticHuman } from "../../../internal/test/motions/analyticHuman";
import { movementRig } from "../../../internal/test/motions/movementRig";
import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanFloor } from "./AutoMovieMotionHumanFloor";

const location: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/templates/locomotion/floor/AutoMovieMotionHumanFloor.test.ts",
  line: 37,
  column: 18,
};

function perform(
  plays: readonly IAutoMovieMotionHumanPlay[],
  props: readonly IAutoMovieMotionPerformance.IProp[] = [],
  frame: IAutoMovieRigidTransform = movementRig.ORIGIN,
): IAutoMoviePerformanceReader {
  const compiler = new AutoMovieCompiler();
  onTestFinished(() => compiler.close());
  let track = AutoMovieMotionHumanChain.subject("actor");
  for (const [index, play] of plays.entries())
    track = track.play({ ...play, location, id: `step${index}` });
  const result = compiler.motion.author.prepare({
    type: "performance",
    id: "floor",
    location,
    props,
    performers: [{
      id: "actor",
      location,
      source: {
        type: "spawn",
        subject: analyticHuman({ id: "body", location }),
        frame,
      },
      actions: track.actions,
    }],
  }, { frames: ["seat", "palmLeft", "palmRight"].map((site) => ({
    type: "site" as const, performer: "actor", path: [site],
  })) });
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  return result.value;
}

function cue(action: IAutoMoviePerformanceReader.IAction, name: string): number {
  const instant = action.instants.find((item) => item.name === name);
  assert.ok(instant, name);
  return instant.filmSecond;
}

function height(reader: IAutoMoviePerformanceReader, filmSecond: number): number {
  const sample = reader.read({ filmSecond });
  if (!sample.success) assert.fail(JSON.stringify(sample.errors));
  return sample.value.performers[0]!.frames[0]!.world.translation.y;
}

const transfer = { kneel: 1.2, stage: 1.2, hold: 1 };
const overRightHip = { ...transfer, lead: "right", side: "right" } as const;

test("fixed palm and knee transfer times lead into three diagonal crawl cycles", () => {
  const reader = perform([
    AutoMovieMotionHumanFloor.crawlDown({ toPalms: 2, settle: 1, hold: 0.5 }),
    AutoMovieMotionHumanFloor.crawl({ count: 3, stride: 0.35, lift: 0.04, lower: 1, cycle: 1.2 }),
  ]);
  const [lower, crawl] = reader.actions;
  assert.ok(lower && crawl);
  assert.equal(cue(lower, "palms"), 2);
  assert.equal(cue(lower, "down"), 3);
  assert.equal(crawl.entry, 3.5);
  assert.ok(cue(crawl, "down") < cue(crawl, "leftHandLiftoff2"));
  assert.ok(cue(crawl, "leftHandLiftoff2") < cue(crawl, "leftHandLiftoff3"));
  for (const part of ["leftHand", "rightHand"])
    assert.ok(reader.contacts.some((item) => item.part === part && item.support.kind === "ground"));
  assert.equal(crawl.exitBase, "kneeling");
  assert.notEqual(height(reader, 2), height(reader, 3));
  for (const time of [2, 2.5, 3, 3.5]) {
    const pose = reader.read({ filmSecond: time });
    if (!pose.success) assert.fail(JSON.stringify(pose.errors));
    for (const frame of pose.value.performers[0]!.frames.slice(1))
      assert.ok(Math.abs(frame.world.translation.y) <= 0.002, JSON.stringify(frame));
  }
});

test("translated crawl cycles retain their phase on reverse reads and follow the entered heading", () => {
  const reader = perform([AutoMovieMotionHumanFloor.crawl({
    count: 12, stride: 0.35, lift: 0.04, lower: 1, cycle: 1.2,
  })], [], { position: { x: 2, y: 1, z: 3 },
    rotation: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 } });
  const read = (filmSecond: number) => {
    const sample = reader.read({ filmSecond });
    if (!sample.success) assert.fail(JSON.stringify(sample.errors));
    return sample.value.performers[0]!.frames[0]!.world.translation;
  };
  for (const offset of [0, 0.3, 0.6, 0.9, 1.2]) {
    const last = read(1 + 11 * 1.2 + offset);
    const first = read(1 + offset);
    assert.ok(Math.abs(last.x - first.x - 11 * 0.35) < 1e-12);
    assert.ok(Math.abs(last.y - first.y) < 1e-12);
    assert.ok(Math.abs(last.z - first.z) < 1e-12);
  }
});

test("the three forms of travel on hands and feet reach their travel phase", () => {
  for (const play of [
    AutoMovieMotionHumanFloor.bearCrawl({ count: 2, stride: 0.35, lift: 0.04, lower: 1, cycle: 1.2 }),
    AutoMovieMotionHumanFloor.inchworm({ count: 2, stride: 0.35, lift: 0.04, lower: 1, cycle: 1.2, rise: 1 }),
  ]) {
    const action = perform([play]).actions[0]!;
    assert.ok(cue(action, "down") < action.interval.end);
  }
  const crab = perform([AutoMovieMotionHumanFloor.crabWalk({ count: 1, lift: 0.04, lower: 1, cycle: 1.2, to: { x: 0, y: 0, z: -0.35 } })]);
  const action = crab.actions[0]!;
  assert.ok(cue(action, "settled") < cue(action, "arrived"));
});

test("each seated posture lowers the pelvis and holds it on the floor", () => {
  for (const [play, seat] of [
    [AutoMovieMotionHumanFloor.sitOnFloor(overRightHip), "seatContact"],
    [AutoMovieMotionHumanFloor.sitCrossLegged(overRightHip), "seatContact"],
    [AutoMovieMotionHumanFloor.sitSideways(overRightHip), "sitSide"],
  ] as const) {
    const film = perform([play]);
    const action = film.actions[0]!;
    const settled = cue(action, "settled");
    assert.ok(cue(action, "kneeContact") < cue(action, seat));
    assert.ok(height(film, settled) < height(film, 0));
    assert.equal(height(film, settled), height(film, action.interval.end));
    assert.ok(film.contacts.some((item) => item.part === "seat" && item.support.kind === "ground" &&
      item.start <= settled && item.end === action.interval.end));
  }
});

test("a lateral descent goes over the hip of the side it ends on", () => {
  for (const kind of ["lateralLeft", "lateralRight"] as const) {
    const film = perform([AutoMovieMotionHumanFloor.lieStill({ ...transfer, kind })]);
    const action = film.actions[0]!;
    const end = cue(action, "settled");
    assert.ok(cue(action, "kneeContact") < cue(action, "seatContact"));
    assert.ok(cue(action, "seatContact") < end);
    const sample = film.read({ filmSecond: end });
    if (!sample.success) assert.fail(JSON.stringify(sample.errors));
    const q = sample.value.performers[0]!.root.rotation;
    const left = 2 * (q.x * q.y + q.w * q.z);
    assert.ok(Math.abs(left - (kind === "lateralLeft" ? -1 : 1)) < 1e-12);
  }
});

test("a rise from the back crosses the seated stance and recovers standing height", () => {
  const film = perform([
    AutoMovieMotionHumanFloor.lieDown({ ...overRightHip, kind: "supine", from: "standing" }),
    AutoMovieMotionHumanFloor.getUp({
      lead: "right",
      route: [
        { stage: "sit", seconds: 1.2, posture: { both: { hip: 90, knee: 90 } } },
        { stage: "squat", seconds: 1.2, posture: { trunk: { pitch: 30 }, both: { hip: 110, knee: 115 } } },
        { stage: "stood", seconds: 1.2, posture: { trunk: { pitch: 0 } } },
      ],
    }),
  ]);
  const [down, up] = film.actions;
  assert.ok(down && up);
  assert.ok(cue(down, "seatContact") < cue(down, "supine"));
  assert.ok(cue(up, "sit") < cue(up, "squat"));
  assert.ok(height(film, cue(up, "standing")) > height(film, cue(down, "settled")) + 0.1);
  const final = film.read({ filmSecond: cue(up, "standing") });
  if (!final.success) assert.fail(JSON.stringify(final.errors));
  assert.deepEqual(final.value.performers[0]!.root, movementRig.ORIGIN);
  for (const side of ["left", "right"]) {
    const plant = film.contacts.find((c) => c.action === up.action && c.part === side + "Foot");
    assert.equal(plant?.start, cue(up, "sit"));
    assert.equal(plant?.end, cue(up, "standing"));
  }
});

test("a turn via the left side and a longitudinal half turn follow a prone entry", () => {
  const reader = perform([
    AutoMovieMotionHumanFloor.lieStill({ ...transfer, kind: "prone" }),
    AutoMovieMotionHumanFloor.turnOver({ ...transfer, via: "left", to: "supine" }),
    AutoMovieMotionHumanFloor.logRoll({ type: "halfTurns", halfTurns: 1, toward: "right", seconds: transfer.stage }),
  ]);
  const [down, turn, roll] = reader.actions;
  assert.ok(down && turn && roll);
  assert.ok(cue(down, "kneeContact") < cue(down, "handsDown"));
  assert.ok(cue(down, "handsDown") < cue(down, "prone"));
  assert.ok(cue(turn, "lateralLeft") < cue(turn, "supine"));
  assert.ok(cue(roll, "rolling") < cue(roll, "rolled"));
  assert.ok(Math.abs(cue(roll, "rolling") + transfer.stage - cue(roll, "rolled")) < 1e-12);
  assert.equal(cue(roll, "rolled"), cue(roll, "settled"));
  const sample = (filmSecond: number) => {
    const value = reader.read({ filmSecond });
    if (!value.success) assert.fail(JSON.stringify(value.errors));
    return value.value.performers[0]!;
  };
  const first = sample(cue(roll, "rolling")), last = sample(cue(roll, "rolled"));
  // After turning over from prone, the performer's right faces world +X.
  assert.ok(last.frames[0]!.world.translation.x > first.frames[0]!.world.translation.x);
  const chest = ({ root: { rotation: q } }: typeof first) => 2 * (q.y * q.z - q.w * q.x);
  assert.ok(chest(first) > 0 && chest(last) < 0);
});

test("both transverse turns pass over the back before returning to the feet", () => {
  const roll: AutoMovieMotionHumanFloor.IRoll = {
    tuck: { trunk: { spine: [30, 0, 0], neck: 25 }, both: { hip: 110, knee: 125 } },
    crouch: 0.8, invert: 0.5, land: 0.5, rise: 1,
  };
  for (const play of [
    AutoMovieMotionHumanFloor.forwardRoll(roll),
    AutoMovieMotionHumanFloor.backwardRoll(roll),
    AutoMovieMotionHumanFloor.roll({ ...roll, direction: "forward" }),
  ]) {
    const action = perform([play]).actions[0]!;
    assert.ok(cue(action, "tucked") < cue(action, "over"));
    assert.ok(cue(action, "over") < cue(action, "rolled"));
    assert.ok(cue(action, "rolled") < cue(action, "risen"));
  }
});

test("the bed supports the side transfer in both directions", () => {
  const bed = AutoMovieMotionHumanObject.prop({
    id: "bed",
    location,
    // Synthetic bed for the analytic rig. The seat is 55 mm below
    // its hip socket and the planted knee is at half a metre.
    subject: AutoMovieArchetypeBed.create({ location, id: "single", kind: "single",
      height: 0.445, thickness: 0.2, mass: 40 }),
    fixed: true,
    frame: { position: { x: 0.8, y: 0, z: 0 }, rotation: movementRig.ORIGIN.rotation },
  });
  const seat = AutoMovieMotionHumanBase.prepareSeating({
    seat: { carrier: bed.id, point: "rightSide", workingSeat: true },
    descent: 0.5, forward: 0.5, settle: 0.5, hold: 1,
    posture: { both: { hip: 90, knee: 90 } },
  });
  const film = perform([
    {
      name: "sit",
      law: {
        type: "human",
        timing: { type: "input" },
        base: { type: "input", operation: "support", name: "body" },
        parts: [],
        policy: {},
      },
      binding: { timing: seat.clock, operands: { body: seat.operation } },
    },
    ...[false, true].map((rise) => AutoMovieMotionHumanFloor.lieOnSurface({
      ...transfer, rise, prop: bed.id, edge: "rightSide", position: "supine",
    })),
  ], [bed], {
    position: { x: 0.3, y: 0, z: 0 },
    rotation: { x: 0, y: -Math.SQRT1_2, z: 0, w: Math.SQRT1_2 },
  });
  const [, lower, rise] = film.actions;
  assert.ok(lower && rise);
  assert.ok(cue(lower, "lateral") < cue(lower, "supine"));
  assert.ok(cue(rise, "lateral") < cue(rise, "seated"));
  assert.ok(film.contacts.some((item) => item.counterpart === bed.id));
  assert.equal(lower.exitBase, "lying");
  assert.equal(rise.exitBase, "seated");
  assert.equal(height(film, cue(lower, "lateral")), height(film, cue(rise, "lateral")));
  assert.equal(height(film, cue(rise, "seated")), height(film, lower.entry));
});
