import { AutoMovieArchetypeCloth, AutoMovieArchetypeCord } from "@automovie/archetypes";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionPerformance,
  IAutoMoviePerformanceReader,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { humanPerformer, motionSession, readPerformance } from "../../../internal/test/motions/humanPerformance";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanTextile as Textile } from "./AutoMovieMotionHumanTextile";

const location: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanTextile.test.ts",
  line: 75, column: 10,
};
const ROTATION = { x: 0, y: 0, z: 0, w: 1 };
const frame = { position: { x: 0, y: 1.17, z: 0.3 }, rotation: ROTATION };
const GRID: AutoMovieMotionHumanObject.ITextile = {
  columns: 3,
  rows: 5,
  friction: 0.4,
  solver: {
    fixedStepDuration: 1 / 480,
    referenceSpeed: 0.6,
    maxSteps: 4000,
    gravity: { x: 0, y: -9.80665, z: 0 },
    drag: 0.3,
    iterations: 4,
    stiffness: { structural: 1, shear: 0.8, bend: 0.2 },
    compliance: { structural: 0.000001, shear: 0.00002, bend: 0.0005 },
  },
};

function at(
  x: number,
  y: number,
  z: number,
): IAutoMovieMotionFrameTargetWorld {
  return {
    type: "world",
    transform: { position: { x, y, z }, rotation: ROTATION },
  };
}

function heldStroke(y: number, z: number): Textile.IStroke {
  return {
    seconds: 0.25,
    to: { left: at(0.24, y, z), right: at(-0.24, y, z) },
  };
}

type Prop = IAutoMovieMotionPerformance.IProp;

function course(prop: Prop): Textile.ICourse {
  return {
    prop: prop.id, approach: 0.25, hold: 0.25, withdraw: 0.25,
    grasp: {
      left: { particle: 0, at: at(0.24, 1.17, 0.29) },
      right: { particle: 4, at: at(-0.24, 1.17, 0.29) },
    },
  };
}

function prepare(play: IAutoMovieMotionHumanPlay, props: Prop[]) {
  return motionSession().motion.author.prepare({
    type: "performance", id: play.name + "-case", location, props,
    performers: [humanPerformer(location, "a", [play])],
  }, {
    frames: ["gripLeft", "gripRight"].map((site) => ({
      type: "site" as const, performer: "a", path: [site] as const,
    })),
  });
}

function performance(play: IAutoMovieMotionHumanPlay, props: Prop[]): IAutoMoviePerformanceReader {
  const result = prepare(play, props);
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  return result.value;
}

function watch(reader: IAutoMoviePerformanceReader, decisive: string, events: Record<string, number>): void {
  const action = reader.actions[0];
  assert.ok(action);
  for (const [name, expected] of Object.entries(events)) {
    const event = action.instants.find((item) => item.name === name);
    assert.ok(event, name);
    assert.equal(event.filmSecond, expected, name);
    if (name === decisive) assert.equal(action.decisive, event.filmSecond);
    readPerformance(reader, event.filmSecond);
  }
}

test("both grips carry the towel edge through lift and fold until release", () => {
  const towel = AutoMovieMotionHumanObject.textile({
    id: "towel", location, frame,
    subject: AutoMovieArchetypeCloth.create({
      location, id: "towel-model", model: "towel",
      width: 0.7, length: 1.35, thickness: 0.0045, arealMass: 0.55,
    }),
  }, GRID);
  const params = {
    ...course(towel), lift: heldStroke(1.28, 0.29), fold: heldStroke(1.205, 0.44),
  };
  const reader = performance(Textile.foldTowel(params), [towel]);
  watch(reader, "folded", { grasped: 0.25, lifted: 0.5, folded: 0.75, released: 1 });
  const grips = reader.contacts.filter(({ kind }) => kind === "grip");
  assert.deepEqual(grips.map(({ part }) => part).sort(), ["leftHand", "rightHand"]);
  assert.ok(grips.every(({ start, end, support }) =>
    start === 0.25 && end === 1 && support.kind === "prop",
  ));
  const farther = performance(Textile.foldTowel({ ...params, fold: heldStroke(1.205, 0.55) }), [towel]);
  assert.notDeepEqual(readPerformance(farther, 0.75).performers[0]!.frames,
    readPerformance(reader, 0.75).performers[0]!.frames);
});

test("a longer sheet snap delays the catch and release", () => {
  const sheet = AutoMovieMotionHumanObject.textile({
    id: "sheet", location, frame,
    subject: AutoMovieArchetypeCloth.create({
      location, id: "sheet-model", model: "sheet",
      width: 2.21, length: 2.515, thickness: 0.00035, arealMass: 0.13,
    }),
  }, GRID);
  const params = {
    ...course(sheet), open: heldStroke(1.36, 0.29),
    snap: heldStroke(1.17, 0.45), catch: heldStroke(1.24, 0.36),
  };
  const reader = performance(Textile.shakeSheet(params), [sheet]);
  watch(reader, "snapped", { opened: 0.5, snapped: 0.75, caught: 1, released: 1.25 });
  const slower = performance(Textile.shakeSheet({
    ...params, snap: { ...params.snap, seconds: 0.4 },
  }), [sheet]);
  assert.ok(slower.actions[0]!.interval.end > reader.actions[0]!.interval.end);
});

test("a rope pull takes two particles and leaves the root free", () => {
  const placement = {
    id: "rope", location, frame,
    subject: AutoMovieArchetypeCord.create({
      location, id: "rope-model", model: "rope", length: 9, diameter: 0.02, linearMass: 0.25,
    }),
  };
  const rope = AutoMovieMotionHumanObject.textile(placement, { ...GRID, columns: 1 });
  const play = Textile.pullRope({ ...course(rope), pull: heldStroke(1.23, 0.15) });
  const reader = performance(play, [rope]);
  watch(reader, "pulled", { grasped: 0.25, pulled: 0.5, released: 0.75 });
  assert.equal(reader.custody.length, 0);
  const grips = reader.contacts.filter(({ kind }) => kind === "grip");
  assert.equal(grips.length, 2);
  assert.deepEqual(grips.map(({ support }) => {
    assert.equal(support.kind, "prop");
    return support.materialParticle;
  }).sort((a, b) => (a ?? 0) - (b ?? 0)), [0, 4]);
  assert.equal(prepare(play, [AutoMovieMotionHumanObject.prop(placement)]).success, false);
});

test("crossing, threading and cinching a lace requires the eye anchor", () => {
  const placement = {
    id: "lace", location, frame,
    subject: AutoMovieArchetypeCord.create({
      location, id: "lace-model", model: "lace", length: 1.2, diameter: 0.004, linearMass: 0.00175,
    }),
  };
  const lace = AutoMovieMotionHumanObject.textile(placement, {
    ...GRID, columns: 1, anchors: [{ id: "eye", particle: 2, position: null }],
  });
  const play = Textile.tieShoelace({
    ...course(lace), cross: heldStroke(1.32, 0.33),
    thread: heldStroke(1.25, 0.39), cinch: heldStroke(1.27, 0.25),
  });
  const reader = performance(play, [lace]);
  watch(reader, "cinched", { crossed: 0.5, threaded: 0.75, cinched: 1, released: 1.25 });
  assert.equal(reader.contacts.filter(({ kind }) => kind === "grip").length, 2);
  const loose = AutoMovieMotionHumanObject.textile(placement, { ...GRID, columns: 1 });
  assert.equal(prepare(play, [loose]).success, false);
});

function flagFixture() {
  const subject = AutoMovieArchetypeCloth.create({
    location, id: "flag-model", model: "flag",
    width: 0.755, length: 1.215, thickness: 0.00035, arealMass: 0.105,
    staffLength: 1.95, staffDiameter: 0.0275, staffMass: 0.695,
  });
  // Place the staff origin so its grip site (y = 0.5975 m) sits in front of the right shoulder.
  const staffFrame = { position: { x: -0.18, y: 0.65, z: 0.3 }, rotation: ROTATION };
  const staff = AutoMovieMotionHumanObject.prop({
    id: "staff", location, frame: staffFrame, subject, held: { subject: "a", side: "right", site: "grip" },
  });
  const panel = { id: "flag", location, frame: staffFrame, subject };
  const params: Textile.IWave = {
    flag: panel.id, staff: staff.id, side: "right", frame: at(0, 0, 0),
    outward: { seconds: 0.25, pose: { ...staffFrame, position: { ...staffFrame.position, x: -0.21 } } },
    inward: { seconds: 0.25, pose: staffFrame },
    settle: { seconds: 0.25, pose: { ...staffFrame, position: { ...staffFrame.position, z: 0.32 } } },
  };
  return { staff, panel, params, staffFrame };
}

test("a right-hand grip alone cannot wave a missing, loose or differently mounted flag", () => {
  const { staff, panel, params } = flagFixture();
  const play = Textile.waveFlag(params);
  const other = AutoMovieMotionHumanObject.prop({ ...panel, id: "other" });
  assert.equal(prepare(play, [staff]).success, false);
  assert.equal(prepare(play, [staff, AutoMovieMotionHumanObject.textile(panel, GRID)]).success, false);
  assert.equal(prepare(play, [
    staff, other, AutoMovieMotionHumanObject.textile(panel, { ...GRID, staff: other.id }),
  ]).success, false);
});

test("the waving hand retains the staff through reversal and the authored closing pose", () => {
  const { staff, panel, params, staffFrame } = flagFixture();
  const props = [staff, AutoMovieMotionHumanObject.textile(panel, { ...GRID, staff: staff.id })];
  const reader = performance(Textile.waveFlag(params), props);
  watch(reader, "reversed", { extended: 0.25, reversed: 0.5, settled: 0.75 });
  assert.ok(reader.custody.some((hold) =>
    hold.prop === staff.id && hold.carrier === "a" && hold.site === "gripRight" &&
    hold.interval.end === 0.75,
  ));
  const slower = performance(Textile.waveFlag({
    ...params, outward: { ...params.outward, seconds: 0.4 },
  }), props);
  watch(slower, "reversed", { extended: 0.4, reversed: 0.65, settled: 0.9 });
  const moved = performance(Textile.waveFlag({
    ...params, settle: { ...params.settle, pose: { ...staffFrame, position: { ...staffFrame.position, z: 0.42 } } },
  }), props);
  assert.notDeepEqual(readPerformance(moved, 0.75).performers[0]!.frames,
    readPerformance(reader, 0.75).performers[0]!.frames);
});
