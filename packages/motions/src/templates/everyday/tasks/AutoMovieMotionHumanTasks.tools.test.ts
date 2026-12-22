import { nclose, qclose, vclose } from "@automovie/config";
import { AutoMovieGeometryFilmToleranceOperations, AutoMovieGeometryRigidTransform as Rigid } from "@automovie/geometry";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionPerformance,
  IAutoMoviePerformanceReader,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { movementModel } from "../../../internal/test/motions/entity/playMovement";
import { heldPose, humanPerformer, motionSession, readPerformance } from "../../../internal/test/motions/humanPerformance";
import { movementRig } from "../../../internal/test/motions/movementRig";
import { AutoMovieMotionHumanTasks as Tasks } from "./AutoMovieMotionHumanTasks";

const location = {
  file: "packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanTasks.tools.test.ts",
  line: 54, column: 10,
};
const ZERO = movementRig.ORIGIN.position;
const TIP = { x: 0.03, y: -0.015, z: 0.01 };
const UP = { x: 0, y: 1, z: 0 };

function tool(id: string, side: "left" | "right"): IAutoMovieMotionPerformance.IProp {
  const sites: IAutoMovieAffordance[] = [
    { id: "grip", kind: "handle", extent: null, frame: {
      translation: ZERO, rotation: movementRig.ORIGIN.rotation, scale: { x: 1, y: 1, z: 1 },
    } },
    { id: "tip", kind: "surface", extent: null, frame: {
      translation: TIP, rotation: movementRig.ORIGIN.rotation, scale: { x: 1, y: 1, z: 1 },
    } },
  ];
  const model = movementModel(movementRig.entity(id + "-model", [
    movementRig.bone("frame", null, ZERO, { type: "fixed" }),
  ], { sites: sites.map((affordance) => ({ id: affordance.id, link: "frame", affordance })) }));
  return {
    id, location, frame: movementRig.ORIGIN, subject: model.declaration,
    points: { tip: { point: TIP, normal: UP } },
    held: { subject: "a", side, site: "grip" },
  };
}

function prepare(play: IAutoMovieMotionHumanPlay, knit: boolean, held = true) {
  const working = tool("tool", "right");
  const { held: grip, ...loose } = working;
  assert.ok(grip);
  return motionSession().motion.author.prepare({
    type: "performance", id: "work", location,
    props: [held ? working : loose, ...(knit ? [tool("resting", "left")] : [])],
    performers: [{
      ...humanPerformer(location, "a", [play]),
      pose: { type: "clinical", pose: { arms: { right: {
        shoulder: { flexion: 35, abduction: 22 }, elbow: { flexion: 75 },
      } } } },
    }],
  }, { frames: [{ type: "joint", performer: "a", path: ["rightHand"] }] });
}

function success(result: ReturnType<typeof prepare>): IAutoMoviePerformanceReader {
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  return result.value;
}

function world(reader: IAutoMoviePerformanceReader, id: string, filmSecond: number): IAutoMovieRigidTransform {
  const result = reader.prop(id, { filmSecond });
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  return result.value;
}

function marks() {
  const reader = success(prepare(heldPose("origin", 1), true));
  const point = Rigid.preparePoint(world(reader, "tool", 0))(TIP);
  const surface = { type: "world" as const, transform: { position: point, rotation: movementRig.ORIGIN.rotation } };
  return { point, surface, leftFrame: world(reader, "resting", 0) };
}

interface IStrokeExpectation {
  prepare(): IAutoMovieMotionHumanPlay;
  points: readonly (readonly [number, IAutoMovieVector3])[];
  name: string;
  decisive: string;
  events: readonly (readonly [string, number])[];
  frame: IAutoMovieMotionFrameTarget;
  digits: boolean;
}

function strokes() {
  const { surface, leftFrame, point } = marks();
  const second: IAutoMovieVector3 = { x: 0.015, y: -0.004, z: 0 };
  const third: IAutoMovieVector3 = { x: 0.015, y: -0.004, z: 0.015 };
  const fourth: IAutoMovieVector3 = { x: 0.015, y: 0.008, z: 0.025 };
  const digit = { type: "pose", digit: "middle", flexion: [8, 4, 2] } as const;
  const paint: Tasks.IPaintStroke = {
    brush: "tool",
    tip: "tip",
    surface,
    path: {
      type: "polyline",
      points: [ZERO, { ...second, y: 0 }, { ...third, y: 0 }],
    },
    seconds: 1,
  };
  const hoe: Tasks.IHoeBed = {
    hoe: "tool",
    blade: "tip",
    bed: surface,
    raised: ZERO,
    bite: second,
    pullEnd: third,
    lifted: fourth,
    lowerSeconds: 0.25,
    pullSeconds: 0.5,
    liftSeconds: 0.25,
  };
  const sew: Tasks.ISewStitch = {
    needle: "tool",
    tip: "tip",
    fabric: surface,
    ready: ZERO,
    pierced: second,
    underFabric: { x: 0.015, y: -0.008, z: 0.008 },
    emerged: third,
    drawn: fourth,
    insertSeconds: 0.25,
    passSeconds: 0.25,
    emergeSeconds: 0.25,
    drawSeconds: 0.25,
    side: "right",
    digits: [{ time: "pierced", digits: [digit], event: "pinchAdjusted" }],
  };
  const local: (shotPoint: IAutoMovieVector3) => IAutoMovieVector3 =
    Rigid.prepareLocalPoint(leftFrame);
  /** Place a world offset from the working tip in the other needle's axes. */
  function loop(offset: IAutoMovieVector3): IAutoMovieVector3 {
    return local({
      x: point.x + offset.x,
      y: point.y + offset.y,
      z: point.z + offset.z,
    });
  }
  const knit: Tasks.IKnitStitch = {
    needle: "tool",
    tip: "tip",
    restingNeedle: { type: "held", prop: "resting" },
    ready: loop(ZERO),
    inserted: loop(second),
    wrapped: loop(third),
    drawn: loop(fourth),
    slipped: loop({ x: 0.005, y: 0.01, z: 0.024 }),
    insertSeconds: 0.25,
    wrapSeconds: 0.25,
    drawSeconds: 0.25,
    slipSeconds: 0.25,
    side: "right",
    digits: [{ time: "wrapped", digits: [digit], event: "yarnGuided" }],
  };
  const bandage: Tasks.IWrapBandage = {
    roll: "tool",
    site: "tip",
    limb: surface,
    path: { type: "polyline", points: [ZERO, second, fourth] },
    seconds: 1.25,
  };
  const rows: readonly IStrokeExpectation[] = [
    {
      name: "paint",
      prepare: () => Tasks.paintStroke(paint),
      points: [[1, { ...third, y: 0 }]],
      decisive: "stroke",
      events: [["stroke", 0]],
      frame: paint.surface,
      digits: false,
    },
    {
      name: "hoe",
      prepare: () => Tasks.hoeBed(hoe),
      points: [[0.25, second], [0.75, third], [1, fourth]],
      decisive: "bite",
      events: [
        ["bite", 0.25],
        ["pullEnd", 0.75],
        ["lifted", 1],
      ],
      frame: hoe.bed,
      digits: false,
    },
    {
      name: "bandage",
      prepare: () => Tasks.wrapBandage(bandage),
      points: [[1.25, fourth]],
      decisive: "wrapped",
      events: [
        ["wrap", 0],
        ["wrapped", 1.25],
      ],
      frame: bandage.limb,
      digits: false,
    },
    {
      name: "sew",
      prepare: () => Tasks.sewStitch(sew),
      points: [[0.25, second], [0.5, sew.underFabric], [0.75, third], [1, fourth]],
      decisive: "pierced",
      events: [
        ["pierced", 0.25],
        ["underFabric", 0.5],
        ["emerged", 0.75],
        ["drawn", 1],
        ["pinchAdjusted", 0.25],
      ],
      frame: sew.fabric,
      digits: true,
    },
    {
      name: "knit",
      prepare: () => Tasks.knitStitch(knit),
      points: [[0.25, second], [0.5, third], [0.75, fourth], [1, { x: 0.005, y: 0.01, z: 0.024 }]],
      decisive: "drawn",
      events: [
        ["inserted", 0.25],
        ["wrapped", 0.5],
        ["drawn", 0.75],
        ["slipped", 1],
        ["yarnGuided", 0.5],
      ],
      frame: knit.restingNeedle,
      digits: true,
    },
  ];
  return { rows, point, leftFrame, hoe, bandage, sew };
}

function cue(action: IAutoMoviePerformanceReader.IAction, name: string, seconds: number): void {
  const events = action.events.filter((event) => event.name === name);
  assert.equal(events.length, 1, name);
  assert.ok(nclose(events[0]!.filmSecond, seconds, 1e-12), name);
}

function refused(result: ReturnType<typeof prepare>, kind: string, axis: string): void {
  assert.equal(result.success, false);
  assert.ok(result.errors.some((error) => error.kind === kind && error.path.includes(axis)),
    JSON.stringify(result.errors));
}

for (const name of ["paint", "hoe", "bandage", "sew", "knit"]) {
  test(`${name} keeps the working grip and reaches the authored tip marks`, () => {
    const { rows, point, leftFrame } = strokes();
    const row = rows.find((candidate) => candidate.name === name)!;
    const play = row.prepare();
    const reader = success(prepare(play, name === "knit"));
    const action = reader.actions[0]!;
    for (const [event, seconds] of row.events) {
      cue(action, event, seconds);
      if (event === row.decisive) assert.equal(action.decisive, seconds);
    }
    const trace = play.binding?.groups?.work?.find((part) => part.type === "traceAlong");
    assert.ok(trace && trace.type === "traceAlong");
    assert.deepEqual(trace.props.frame, row.frame);
    assert.equal(action.defaults.some(({ key }) => key === "contact.touch"), row.digits);
    const expected = name === "knit" ? ["leftHand:resting", "rightHand:tool"] : ["rightHand:tool"];
    const grips: string[] = [];
    const feet: string[] = [];
    for (const contact of reader.contacts) {
      assert.ok(nclose(contact.start, 0, 1e-12) && nclose(contact.end, action.interval.end, 1e-12));
      if (contact.kind === "plant") feet.push(contact.part);
      else {
        assert.ok(contact.kind === "grip" && contact.support.kind === "prop");
        grips.push(`${contact.part}:${contact.support.subject}`);
      }
    }
    assert.deepEqual(feet.sort(), ["leftFoot", "rightFoot"]);
    assert.deepEqual(grips.sort(), expected);
    assert.deepEqual(reader.custody.map(({ carrier, bone, prop, interval }) => {
      assert.equal(carrier, "a");
      assert.deepEqual(interval, action.interval);
      return `${bone}:${prop}`;
    }).sort(), expected);
    assert.deepEqual(reader.simulations, []);

    function wrist(filmSecond: number) {
      return readPerformance(reader, filmSecond).performers[0]!.frames[0]!.world;
    }
    const entry = wrist(0);
    const local = Rigid.prepareLocalPoint({ position: entry.translation, rotation: entry.rotation })(point);
    function checkTip(seconds: number, offset: IAutoMovieVector3): void {
      const mark = { x: point.x + offset.x, y: point.y + offset.y, z: point.z + offset.z };
      // A knitted loop lies on the resting needle and goes wherever that needle is held.
      const target = name === "knit"
        ? Rigid.preparePoint(world(reader, "resting", seconds))(Rigid.prepareLocalPoint(leftFrame)(mark))
        : mark;
      const hand = wrist(seconds);
      const tip = Rigid.preparePoint(world(reader, "tool", seconds))(TIP);
      const heldTip = Rigid.preparePoint({ position: hand.translation, rotation: hand.rotation })(local);
      for (const actual of [tip, heldTip])
        assert.ok(vclose(actual, target, AutoMovieGeometryFilmToleranceOperations.FILM_SITE),
          `the tip reaches its mark at ${seconds} s`);
    }
    checkTip(0, ZERO);
    for (const [seconds, offset] of row.points) checkTip(seconds, offset);
    const mid = wrist(0.61);
    wrist(0.14);
    const replay = wrist(0.61);
    assert.ok(vclose(mid.translation, replay.translation) && qclose(mid.rotation, replay.rotation));
    if (name === "paint") {
      const repeat = play.law.policy.interrupts?.paintStroke?.[0];
      assert.ok(repeat?.window.start === 1 && repeat.window.end === 1 && repeat.keep?.includes("grip"));
    }
  });

  test(`${name} refuses an unheld tool without publishing its stroke`, () => {
    const row = strokes().rows.find((candidate) => candidate.name === name)!;
    const result = prepare(row.prepare(), name === "knit", false);
    if (name === "sew" || name === "knit") {
      // The needle's carry requirement precedes the tool trace.
      assert.equal(result.success, false);
      assert.ok(result.errors.some((error) =>
        error.kind === "reference" && error.value === "tool" && error.producer === "motion.custody"));
    } else refused(result, "reference", "effector.prop");
    // A refusal still returns what holds without the refused act, so the tool must be in no hand there.
    assert.ok(!result.value?.custody.some(({ prop }) => prop === "tool"));
    assert.ok(!result.value?.contacts.some(({ support }) => support.kind === "prop" && support.subject === "tool"));
  });
}

test("refuses missing sites, collapsed pulls and simultaneous digit keys", () => {
  const { bandage, hoe, sew } = strokes();
  refused(prepare(Tasks.wrapBandage({ ...bandage, site: "absent" }), false), "reference", "effector.site");
  refused(prepare(Tasks.hoeBed({ ...hoe, pullSeconds: 0 }), false), "timing", "times[2]");
  refused(prepare(Tasks.sewStitch({ ...sew, digits: [sew.digits[0]!, sew.digits[0]!] }), false),
    "parameter", "keys[1].time");
});

test("the laying hand releases the brick only after its bedding dwell", () => {
  const { surface } = marks();
  const params: Tasks.ISetBrick = {
    brick: "tool", side: "right", beddingSite: "tip", course: surface,
    approachSeconds: 0.5, bedSeconds: 0.25, withdrawSeconds: 0.25,
    // Direct approach and synthetic withdrawal from the custody placement fixture.
    setback: 0, retreat: 0.25,
  };
  const reader = success(prepare(Tasks.setBrick(params), false));
  const action = reader.actions[0]!;
  cue(action, "bedded", 0.5);
  cue(action, "released", 0.75);
  assert.equal(action.decisive, 0.5);
  assert.ok(reader.contacts.some(({ part, kind, support, start, end }) =>
    part === "rightHand" && kind === "grip" && support.kind === "prop" &&
    support.subject === params.brick && nclose(start, 0, 1e-12) && nclose(end, 0.75, 1e-12)));
  for (const t of [0.5, 0.75, 1])
    assert.ok(vclose(Rigid.preparePoint(world(reader, "tool", t))(TIP),
      surface.transform.position, AutoMovieGeometryFilmToleranceOperations.FILM_SITE));
  const wrong = prepare(Tasks.setBrick({ ...params, side: "left" }), false);
  assert.equal(wrong.success, false);
  assert.ok(wrong.errors.some(({ kind, value }) => kind === "reference" && value === params.brick),
    JSON.stringify(wrong.errors));
});
