import { AutoMovieArchetypeBed } from "@automovie/archetypes";
import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionPerformance,
  IAutoMoviePerformanceReader,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { onTestFinished, test } from "vitest";

import { here } from "../../../internal/test/here";
import { analyticHuman } from "../../../internal/test/motions/analyticHuman";
import { movementRig } from "../../../internal/test/motions/movementRig";
import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanFloor } from "./AutoMovieMotionHumanFloor";

const location = here();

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

function read(reader: IAutoMoviePerformanceReader, filmSecond: number) {
  const sample = reader.read({ filmSecond });
  if (!sample.success) assert.fail(JSON.stringify(sample.errors));
  return sample.value.performers[0]!;
}

function height(reader: IAutoMoviePerformanceReader, filmSecond: number): number {
  return read(reader, filmSecond).frames[0]!.world.translation.y;
}

/** The parts of the body that touch the ground at a second. */
function onGround(reader: IAutoMoviePerformanceReader, filmSecond: number): ReadonlySet<string> {
  return new Set(reader.contacts.filter((item) =>
    item.support.kind === "ground" && item.start <= filmSecond && filmSecond < item.end).map((item) => item.part));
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
  // In each of the three cycles a hand and the opposite knee are off the floor together.
  for (const cycle of [1, 2, 3])
    for (const [hand, knee, planted] of [
      ["leftHand", "rightKnee", ["rightHand", "leftLowerLeg"]],
      ["rightHand", "leftKnee", ["leftHand", "rightLowerLeg"]],
    ] as const) {
      const from = cue(crawl, `${hand}Liftoff${cycle}`), to = cue(crawl, `${hand}Touchdown${cycle}`);
      assert.equal(cue(crawl, `${knee}Liftoff${cycle}`), from);
      assert.equal(cue(crawl, `${knee}Touchdown${cycle}`), to);
      assert.ok(Math.abs(to - from - 0.6) < 1e-12);
      assert.deepEqual(onGround(reader, (from + to) / 2), new Set(planted));
    }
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

test("a bear crawl swings diagonal limbs, an inchworm both hands before both feet, and a crab walk goes back", () => {
  const gait = { stride: 0.35, lift: 0.04, lower: 1, cycle: 1.2 };
  for (const { play, down, end, count, name, planted } of [
    { play: AutoMovieMotionHumanFloor.bearCrawl({ ...gait, count: 2 }), name: "bearCrawl", down: "down", end: "end", count: 2,
      planted: [["rightHand", "leftFoot"], ["leftHand", "rightFoot"]] },
    { play: AutoMovieMotionHumanFloor.inchworm({ ...gait, count: 2, rise: 1 }), name: "inchworm", down: "down", end: "rising", count: 2,
      planted: [["leftFoot", "rightFoot"], ["leftHand", "rightHand"]] },
    { play: AutoMovieMotionHumanFloor.crabWalk({ count: 1, lift: 0.04, lower: 1, cycle: 1.2, to: { x: 0, y: 0, z: -0.35 } }),
      name: "crabWalk", down: "settled", end: "arrived", count: 1, planted: [["rightHand", "leftFoot"], ["leftHand", "rightFoot"]] },
  ]) {
    assert.equal(play.name, name);
    const film = perform([play]);
    const action = film.actions[0]!;
    const from = cue(action, down), to = end === "end" ? action.interval.end : cue(action, end);
    assert.ok(Math.abs(to - from - 1.2 * count) < 1e-12);
    for (let cycle = 0; cycle < count; ++cycle)
      for (const [half, parts] of planted.entries())
        assert.deepEqual(onGround(film, from + 1.2 * (cycle + 0.25 + half / 2)), new Set(parts), name);
    const gone = read(film, to).frames[0]!.world.translation.z - read(film, from).frames[0]!.world.translation.z;
    assert.ok(Math.abs(gone - (name === "crabWalk" ? -0.35 : 0.35 * count)) < 1e-9, name);
  }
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

test("a stated way down takes its own postures, instants and seconds", () => {
  const play = AutoMovieMotionHumanFloor.goDown({
    route: [
      { posture: "kneel", name: "knee", seconds: 0.9, lead: "left" },
      { posture: "quadruped", name: "hands", seconds: 0.6 },
      { ...AutoMovieMotionHumanFloor.overHip("left", "hip", 0.7) },
      { posture: "supine", name: "back", seconds: 1.1 },
    ],
    hold: 2,
  });
  assert.deepEqual(play.binding?.timing?.phases.map(({ name, length }) => [name, length]), [
    ["moving", 0.9], ["knee", 0.6], ["hands", 0.7], ["hip", 1.1], ["back", 2],
  ]);
  const body = play.binding?.operands?.body;
  assert.ok(body?.type === "lieDown");
  assert.deepEqual(body.props.route.map(({ posture, time }) => [posture, time]), [
    ["kneel", "knee"], ["quadruped", "hands"], ["sitSide", "hip"], ["supine", "back"],
  ]);
});

test("a manner divides every length of a descent by its pace", () => {
  for (const pace of [1, 1.5]) {
    const action = perform([AutoMovieMotionHumanFloor.lieDown({
      ...overRightHip, kind: "supine", from: "standing", manner: { pace },
    })]).actions[0]!;
    for (const [name, second] of [["kneeContact", 1.2], ["seatContact", 2.4], ["settled", 3.6]] as const)
      assert.ok(Math.abs(cue(action, name) - second / pace) < 1e-12, name);
    assert.ok(Math.abs(action.interval.end - 4.6 / pace) < 1e-12);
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

test("a roll goes over the head and the back towards its own side before it returns to the feet", () => {
  const roll: AutoMovieMotionHumanFloor.IRoll = {
    tuck: { trunk: { spine: [30, 0, 0], neck: 25 }, both: { hip: 110, knee: 125 } },
    crouch: 0.8, invert: 0.5, land: 0.5, rise: 1,
  };
  // How far the head end of the body points up, and how far the chest does.
  const up = ({ root: { rotation: q } }: ReturnType<typeof read>) => 1 - 2 * (q.x * q.x + q.z * q.z);
  const chest = ({ root: { rotation: q } }: ReturnType<typeof read>) => 2 * (q.y * q.z - q.w * q.x);
  for (const [play, sign] of [
    [AutoMovieMotionHumanFloor.forwardRoll(roll), 1],
    [AutoMovieMotionHumanFloor.backwardRoll(roll), -1],
    [AutoMovieMotionHumanFloor.roll({ ...roll, direction: "forward" }), 1],
    [AutoMovieMotionHumanFloor.roll({ ...roll, direction: "backward" }), -1],
  ] as const) {
    const film = perform([play]);
    const action = film.actions[0]!;
    const tucked = cue(action, "tucked"), over = cue(action, "over");
    const rolled = cue(action, "rolled"), risen = cue(action, "risen");
    assert.ok(Math.abs(tucked - roll.crouch) < 1e-12);
    assert.ok(Math.abs(over - tucked - roll.invert) < 1e-12);
    assert.ok(Math.abs(rolled - over - roll.land) < 1e-12);
    assert.ok(Math.abs(risen - rolled - roll.rise) < 1e-12);
    // Upside down at the crown, face down before it and face up after it, backward the other way about.
    assert.ok(Math.abs(up(read(film, over)) + 1) < 1e-9);
    assert.ok(sign * chest(read(film, (tucked + over) / 2)) < 0);
    assert.ok(sign * chest(read(film, (over + rolled) / 2)) > 0);
    // The back bears between the head and the feet forward, and between the feet and the head backward.
    const [from, to] = sign > 0 ? [over, rolled] : [tucked, over];
    assert.ok(film.contacts.some((item) => item.support.kind === "ground" &&
      (item.part === "back" || item.part === "seat") && item.start < to && from < item.end));
    assert.ok(sign * (read(film, risen).root.position.z - read(film, 0).root.position.z) > 0);
    assert.ok(Math.abs(up(read(film, risen)) - 1) < 1e-9);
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
