import { AutoMovieGeometryMath, AutoMovieGeometryQuaternion, AutoMovieGeometryTolerance } from "@automovie/geometry";
import assert from "node:assert/strict";
import type { IAutoMovieDirection, IAutoMovieStagingGroup, IAutoMovieStagingStatement } from "@automovie/interface";
import { expectTypeOf, test } from "vitest";

import { LEVEL } from "../../../internal/statement/LEVEL";
import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { facing } from "../../../internal/statement/facing";
import { onPart } from "../../../internal/statement/onPart";
import { sum } from "../../../internal/statement/sum";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { animalActLasts } from "../../../internal/test/staging/animalActLasts";
import { animalGait } from "../../../internal/test/staging/animalGait";
import { assertActJoins } from "../../../internal/test/staging/assertActJoins";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { drawActs } from "../../../internal/test/staging/drawActs";
import { drawnAbout } from "../../../internal/test/staging/drawnAbout";
import { findStatement } from "../../../internal/test/staging/findStatement";
import { initialFrames } from "../../../internal/test/staging/initialFrames";
import { numberOf } from "../../../internal/test/staging/numberOf";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { placeWalker } from "../../../internal/test/staging/placeWalker";
import { platformRide } from "../../../internal/test/staging/platformRide";
import { playActs } from "../../../internal/test/staging/playActs";
import { readSupports } from "../../../internal/test/staging/readSupports";
import { secondsOf } from "../../../internal/test/staging/secondsOf";
import { sharedDraws } from "../../../internal/test/staging/sharedDraws";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { velocityAt } from "../../../internal/test/staging/velocityAt";
import { AutoMovieMotionAnimal } from "./AutoMovieMotionAnimal";
import { AutoMovieMotionLegs } from "./AutoMovieMotionLegs";

useStageCompiler();

const GROUND = onPart("ground", "top");
const TRUNK = onPart("horse", "trunk");
/** Every foot stands where it was from the begin to the end. */
const STAY = [{ from: "begin", to: null }];

test("an absent support is reported for planted feet while the act keeps its clock", (): void => {
  const { played, errors } = drawActs({
    seconds: 1,
    bodies: [placeWalker({ id: "carrier", legs: 2, height: 0.52, speed: 0 })],
    statements: [AutoMovieMotionAnimal.does({
      id: "wait", from: STAGE_START, body: "carrier", trunk: onPart("carrier"),
      ground: onPart("absentPlatform", "top"), size: 0.52, feet: ["foot0", "foot1"],
      what: { others: STAY, beats: [{ name: "ready", arrives: 0.4 }, { name: "done", arrives: 0.6 }] },
    })],
  });
  assertNear(played.second("wait/ready"), 0.4, "first beat");
  assertNear(played.second("wait/way/feet/ready"), played.second("wait/ready"), "feet share the first beat");
  assertNear(played.second("wait/way/feet/end"), played.second("wait/end"), "feet share the last beat");
  assertNear(played.second("wait/end"), 1, "remaining motion");
  assert.ok(errors.some(({ reason }) => reason.includes("absentPlatform")), JSON.stringify(errors));
  assert.equal(played.motion.relations.length, 0, "no invented support in world space");
});

test.each([0.4, 0.5])("a sliding foot leaves after %s seconds while the other stays planted", (ready) => {
  const carrier = placeWalker({ id: "carrier", legs: 2, height: 0.52, speed: 0 });
  const ground = placeBox({ id: "ground", half: { x: 1, y: 0.1, z: 1 }, mass: null, at: { x: 0, y: -0.1, z: 0 } });
  const start = initialFrames(carrier);
  const floor = initialFrames(ground)("top").position.y;
  for (const foot of ["foot0", "foot1"]) assertNear(start(foot).position.y, floor, `${foot} begins on the floor`);
  const played = playActs({
    seconds: 1.6, gravity: 0, bodies: [ground, carrier],
    statements: [AutoMovieMotionAnimal.does({
      id: "slide", from: STAGE_START, body: "carrier", trunk: onPart("carrier"), ground: GROUND, size: 0.52, feet: ["foot0", "foot1"],
      what: {
        others: STAY,
        stands: { foot0: [{ from: "begin", to: null, slides: true }] },
        beats: [
          { name: "ready", arrives: ready, raised: { foot0: { z: 0 } } },
          { name: "forward", arrives: 1 - ready, sets: "ready", raised: { foot0: { z: 0.12 } } },
          { name: "home", arrives: 0.5, sets: "forward", raised: { foot0: { z: 0 } } },
        ],
      },
    })],
  }, (result) => JSON.stringify({
    times: result.motion.instants.map(({ statement, second }) => [statement.path.join("/"), second]),
    interval: result.motion.interval,
    supports: result.motion.relations.map(({ statement, interval }) => [statement.path.join("/"), interval]),
  }));
  assertActJoins(played, "carrier", [null, "foot0", "foot1"], ["slide/ready", "slide/forward", "slide/home"]);
  for (const [second, ahead] of [[ready, 0], [1, 0.12], [1.5, 0]] as const) {
    const pose = played.pose("carrier", second);
    assertNear(pose("foot0").position.z - start("foot0").position.z, ahead * 0.52, "slide along the floor");
    assertNear(pose("foot0").position.y, floor, "sliding foot stays on the floor");
    assertNear(pose("foot1").position.y, floor, "planted foot stays on the floor");
    assertNear(pose("foot1").position.z, start("foot1").position.z, "other foot stays planted");
    assert.equal(played.reader.read({ second, side: "left" }).relations.length, 2);
  }
});

test("planted feet follow a moving platform until the act is called off", (): void => {
  const played = playActs(platformRide("cut"));
  assert.equal(played.motion.relations.length, 2);
  for (const { interval } of played.motion.relations) {
    assertNear(interval.start, 0, "planted from the start");
    assertNear(interval.end, 0.5, "contact ends at the cut");
  }
  const advance = played.frame("ground", "top", 0.5, "left").position.z - played.frame("ground", "top", 0).position.z;
  assertNear(advance, 0.02, "moving platform");
  assert.deepEqual((["left", "right"] as const).map((side) => played.reader.read({ second: 0.5, side }).relations.length), [2, 0]);
  const events = played.motion.events.filter(({ kind, statement }) => kind !== "instant" && statement.path[0] === "ride");
  assert.ok(events.some(({ second, kind }) => second === 0.5 && kind === "end"));
  assert.ok(events.every(({ second }) => second <= 0.5));
  for (const foot of ["foot0", "foot1"]) {
    for (const side of ["left", "right"] as const)
      assertNear(velocityAt(played, "carrier", foot, 0.5, side).z, 0.04, foot + " speed from the " + side, 0.001);
    const before = played.frame("carrier", foot, 0.5, "left").position;
    assertNear(before.z - played.frame("carrier", foot, 0).position.z, advance, "foot stays on its place on the platform");
    const after = played.frame("carrier", foot, 0.5).position;
    assertNear(AutoMovieGeometryMath.hypot(before.x - after.x, before.y - after.y, before.z - after.z), 0, "no jump at the cut");
  }
});

test("the moving platform keeps its declared keys with and without a rider", (): void => {
  const results = (["alone", "through", "cut"] as const).map((mode) => {
    const feet = ["foot0", "foot1"];
    const { played, errors } = drawActs({ ...platformRide(mode), report: ["corrections"] });
    const keys = [0, 0.5, 1].map((second) => {
      const z = played.frame("ground", "top", second, "left").position.z;
      const drift = mode === "alone" || (mode === "cut" && second > 0.5) ? [] : feet.map((foot) =>
        played.frame("carrier", foot, second, "left").position.z - played.frame("carrier", foot, 0).position.z - z);
      return { second, z, drift };
    });
    return {
      mode, keys, errors,
      corrections: played.report.corrections?.filter(({ coordinate }) => coordinate === null),
      answers: played.report.statements.filter(({ statement }) => statement.path.at(-1) === "platform"),
    };
  });
  assert.ok(results.every(({ errors, keys }) => !errors.length && keys.every(({ second, z, drift }) =>
    Math.abs(z - 0.04 * second) <= 0.001 && drift.every((value) => Math.abs(value) <= 0.001))), JSON.stringify(results));
});

function flatten(statements: readonly IAutoMovieStagingStatement[]): readonly IAutoMovieStagingStatement[] {
  return statements.flatMap((statement) => (statement.type === "group" ? [statement, ...flatten(statement.statements)] : [statement]));
}

// The time of one characteristic pose, its bearing sites at that beat and the end of the act.
const four = ["leftFore", "leftHind", "rightFore", "rightHind"];
const hind = ["leftHind", "rightHind"];
const fore = ["leftFore", "rightFore"];
const acts = {
  rear: ["rises", 1.05, hind, 2.15],
  levade: ["rises", 1.05, hind, 2.85],
  pesade: ["rises", 1.05, hind, 2.65],
  buck: ["strikes", 0.65, fore, 1.05],
  kick: ["strikes", 0.65, fore, 1.05],
  leap: ["peaks", 0.925, [], 1.5],
  hop: ["peaks", 0.8, [], 1.25],
  courbette: ["peaks", 0.85, [], 1.35],
  capriole: ["peaks", 1, [], 1.65],
  startle: ["peaks", 0.775, [], 1.2],
  bow: ["bows", 1.2, ["leftFore", ...hind], 2.8],
  sit: ["sits", 1, ["haunches", ...four], 2.5],
  lie: ["lies", 2.5, ["haunches", "leftCarpus", "rightCarpus", "sternum"], 5.8],
  fall: ["falls", 0.85, ["leftFlank"], 1.65],
  spin: ["lifts1", 0.2625, ["leftFore", ...hind], 1.75],
  baulk: ["goes", 0.25, four, 1.75],
  "set-back": ["goes", 0.5, four, 2.3],
  "camp-out": ["goes", 0.8, four, 2.6],
  lean: ["goes", 0.6, four, 2.2],
  "lift-fore": ["lifts", 0.9, ["leftHind", "rightFore", "rightHind"], 3],
  "lift-hind": ["lifts", 0.9, ["leftFore", "rightFore", "rightHind"], 3],
  "cow-kick": ["lifts", 0.65, ["leftFore", "rightFore", "rightHind"], 1.4],
  strike: ["lifts", 0.65, ["leftFore", ...hind], 1.4],
  stamp: ["lifts", 0.6, ["leftFore", "leftHind", "rightFore"], 1.17],
  paw: ["lifts", 0.65, ["leftHind", "rightFore", "rightHind"], 1.4],
  rest: ["lifts", 0.9, ["leftFore", "leftHind", "rightFore"], 3],
  graze: ["goes", 1.2, four, 3.9],
  "look-up": ["goes", 0.5, four, 2],
  "look-aside": ["goes", 0.6, four, 2.2],
  "ears-back": ["goes", 0.25, four, 1.5],
  "ears-ahead": ["goes", 0.25, four, 1.5],
  flehmen: ["goes", 0.8, four, 3.1],
  yawn: ["goes", 0.8, four, 2.4],
  "tail-up": ["goes", 0.4, four, 1.8],
  threaten: ["goes", 0.35, four, 1.5],
  chew: ["rests", 3.3, four, 3.3],
  shake: ["rests", 1.04, four, 1.04],
  swish: ["rests", 2.45, four, 2.45],
  wag: ["rests", 1.56, four, 1.56],
} satisfies Record<AutoMovieMotionAnimal.IActName, [string, number, readonly string[], number]>;

test.each(Object.keys(acts) as AutoMovieMotionAnimal.IActName[])("%s shares its beat with the declared supports", (what) => {
  const act = AutoMovieMotionAnimal.does({
    id: "animal", from: STAGE_START, body: "horse", trunk: TRUNK, ground: GROUND, size: 1.5, feet: AutoMovieMotionAnimal.FEET, what,
  });
  const [beat, at, sites, end] = acts[what];
  const course = findStatement(act, "way/feet", "group");
  const clock = secondsOf(act);
  assertNear(clock(beat), at, beat, 1e-12);
  assertNear(clock("end"), end, "end", 1e-12);
  assertNear(clock("way/feet/" + beat), at, "feet", 1e-12);
  assertNear(clock("way/feet/end"), end, "feet end", 1e-12);
  assert.deepEqual(readSupports(course, "horse", "Animal").sites(beat), sites);
});

test("a lying animal rests on sternum and haunches until it stands", (): void => {
  const act = AutoMovieMotionAnimal.does({ id: "lie", from: STAGE_START, body: "horse", trunk: TRUNK, ground: GROUND, size: 1.5, feet: AutoMovieMotionAnimal.FEET, what: "lie" });
  const heights = trunkHeights(act);
  assert.equal(heights.length, AutoMovieMotionAnimal.ACTS.lie.beats.length);
  // While it lies down and gets up, what bears it decides the height. Its last beat stands as high as at the begin.
  for (const height of heights.slice(0, -1)) assert.deepEqual(height, { type: "open" });
  assert.deepEqual(heights.at(-1), { type: "held", value: sum({ value: 0, factor: 1.5 }) });
  const relations = flatten(act.statements).filter((statement) => statement.type === "relation");
  for (const site of ["sternum", "haunches"]) {
    const rest = relations.find(({ b }) => JSON.stringify(b) === JSON.stringify(facing(onPart("horse", site))));
    assert.deepEqual(rest?.during, { type: "interval", from: { type: "instant", id: "@Passage/lies" }, to: { type: "instant", id: "@Passage/props" } }, site);
  }
});

/** The height that each goal for the place of an open trunk wants, in the order of the beats. */
function trunkHeights(act: IAutoMovieStagingGroup): readonly (IAutoMovieDirection | undefined)[] {
  return findStatement(act, "way/trunk/way", "group").statements.flatMap((goal) => {
    if (goal.type !== "goal" || !goal.id.startsWith("named0")) return [];
    assert.ok(goal.aim.type === "frame");
    return [goal.aim.hold?.y];
  });
}

test("the seat leaves height to its support", () => {
  type IRow = AutoMovieMotionAnimal.IRow;
  interface IOpen { readonly name: string; readonly arrives: number; readonly trunk: { readonly y: null } }
  expectTypeOf<{ others: []; openTrunk: true; beats: [IOpen] }>().toExtend<IRow>();
  // The path of a led trunk needs each axis, and an act without a beat has no end.
  expectTypeOf<{ others: []; beats: [IOpen] }>().not.toExtend<IRow>();
  expectTypeOf<{ others: []; beats: [] }>().not.toExtend<IRow>();
  const sit = AutoMovieMotionAnimal.does({ id: "sit", from: STAGE_START, body: "horse", trunk: TRUNK, ground: GROUND, size: 1.5, feet: AutoMovieMotionAnimal.FEET, what: "sit" });
  assert.deepEqual(trunkHeights(sit), AutoMovieMotionAnimal.ACTS.sit.beats.map(() => ({ type: "open" })));
  const declared = AutoMovieMotionAnimal.does({
    id: "customOpen", from: STAGE_START, body: "horse", trunk: TRUNK, ground: GROUND, size: 1.5, feet: AutoMovieMotionAnimal.FEET,
    what: { others: STAY, openTrunk: true, beats: [{ name: "low", arrives: 0.5, trunk: { y: -0.1 } }] },
  });
  assert.deepEqual(trunkHeights(declared), [{ type: "held", value: sum({ value: -0.1, factor: 1.5 }) }], "a stated height of an open trunk is a goal");
});

test("a leap tucks all four hooves under the moving trunk", () => {
  const leap = flatten(AutoMovieMotionAnimal.does({ id: "leap", from: STAGE_START, body: "horse", trunk: TRUNK, ground: GROUND, size: 1.5, feet: AutoMovieMotionAnimal.FEET, what: "leap" }).statements);
  const tuckedGoals = leap.filter((statement) => statement.type === "goal" && statement.aim.type === "frame" && statement.aim.in.type === "carried");
  assert.ok(tuckedGoals.length >= 4);

});

test("rearing pivots the trunk about the hind feet", () => {
  const rear = AutoMovieMotionAnimal.does({ id: "rear", from: STAGE_START, body: "horse", trunk: TRUNK, ground: GROUND, size: 1.5, feet: AutoMovieMotionAnimal.FEET, what: "rear" });
  const { course } = findStatement(rear, "way/trunk/way/goes", "path");
  assert.ok(course.type === "points" && course.frame.type === "carried" && course.in.type === "held");
  const pivot = course.frame.frame;
  assert.ok(pivot.type === "held" && pivot.frame.type === "aligned" && pivot.frame.place.type === "between");
  assert.deepEqual(pivot.frame.place.members, ["leftHind", "rightHind"].map((site) => ({ frame: onPart("horse", site), weight: 1 })));
});

test("a row says how the feet stand that it does not name, and what bears a further site", (): void => {
  const bench = onPart("bench", "top");
  const stands = (others: AutoMovieMotionAnimal.IRow["others"]) => findStatement(AutoMovieMotionAnimal.does({
    id: "shifts", from: STAGE_START, body: "horse", trunk: TRUNK, ground: GROUND, size: 1.5, feet: AutoMovieMotionAnimal.FEET,
    what: {
      others, stands: { leftFore: [{ from: "up", to: null }] },
      rests: [{ site: "sternum", on: null, from: "up", to: "down" }, { site: "haunches", on: bench, from: "up", to: null }],
      beats: [{ name: "up", arrives: 0.4 }, { name: "down", arrives: 0.4 }],
    },
  }), "way/feet/way", "group").statements.filter((statement) => statement.type === "relation");
  const bearing = (others: AutoMovieMotionAnimal.IRow["others"]) => stands(others).map(({ b, during }) => {
    assert.ok(b.type === "offset" && b.from.type === "body" && during.to?.type === "instant");
    return [b.from.frame, during.to.id];
  });
  const rests = [["sternum", "@Passage/down"], ["haunches", "@Animal/end"]];
  assert.deepEqual(bearing([]), [["leftFore", "@Animal/end"], ...rests]);
  assert.deepEqual(bearing([{ from: "begin", to: "up" }]),
    [["leftFore", "@Animal/end"], ["rightFore", "@Passage/up"], ["leftHind", "@Passage/up"], ["rightHind", "@Passage/up"], ...rests]);
  const [, sternum, haunches] = stands([]);
  assert.deepEqual([sternum!.a, haunches!.a], [GROUND, bench]);
});

test("a foot that comes down with the last beat lands there, and sets out where its row says", (): void => {
  const landing = (sets?: string) => {
    const { statements } = findStatement(AutoMovieMotionAnimal.does({
      id: "lands", from: STAGE_START, body: "horse", trunk: TRUNK, ground: GROUND, size: 1.5, feet: ["leftFore"],
      what: {
        others: [], stands: { leftFore: [{ from: "begin", to: "up" }, { from: "down", to: null, at: { z: 0.2 }, ...(sets === undefined ? {} : { sets }) }] },
        beats: [{ name: "up", arrives: 0.4 }, { name: "down", arrives: 0.4 }],
      },
    }), "way/feet/way", "group");
    // An interval from the last beat to the end of the act would be empty.
    assert.equal(statements.filter(({ type }) => type === "relation").length, 1);
    const goal = statements.find(({ type }) => type === "goal");
    assert.ok(goal?.type === "goal" && goal.aim.type === "frame");
    assert.deepEqual(goal.when, { type: "moment", at: { type: "instant", id: "@Passage/down" } });
    assert.deepEqual(goal.aim.frame, facing(onPart("horse", "leftFore")));
    assert.deepEqual(goal.aim.hold, AutoMovieMotionLegs.STANDS);
    return goal.approach;
  };
  assert.equal(landing(), undefined);
  assert.deepEqual(landing("up"), { from: { type: "instant", id: "@Animal/up" } });
});

test("a drawn size, and a drawn place and turn that several feet share, have one name wherever the act uses them", (): void => {
  const names = sharedDraws(AutoMovieMotionAnimal.does({
    id: "shifts", from: STAGE_START, body: "horse", trunk: TRUNK, ground: GROUND, size: drawnAbout(1.5), feet: AutoMovieMotionAnimal.FEET,
    what: {
      over: ["leftHind", "rightHind"],
      others: [{ from: "begin", to: "up" }, { from: "down", to: "still", at: { x: drawnAbout(0.05), z: drawnAbout(0.2) }, turn: drawnAbout(10), sets: "up" }],
      beats: [{ name: "up", arrives: 0.4, trunk: { y: -0.05 } }, { name: "down", arrives: 0.4 }, { name: "still", arrives: 0.4 }],
    },
  }));
  assert.deepEqual(names, new Map([
    [1.5, "@Animal/size"], [0.05, "@Animal/others1.x"], [0.2, "@Animal/others1.z"], [10, "@Animal/others1.turn"],
  ]));
});

test("a horse and a foal walk with the same stride, lift, sink and tolerance in trunk heights", () => {
  for (const size of [1.5, 0.6]) {
    const walk = AutoMovieMotionLegs.go({
      id: "walk", from: STAGE_START, body: "horse", trunk: TRUNK, passes: 2, ...animalGait("walk", size),
    });
    const { course, tolerance } = findStatement(walk, "way/steps/way/carries", "path");
    assert.ok(course.type === "points");
    assertNear(numberOf(tolerance?.distance), 0.02 * size, "allowed departure", 1e-12);
    // Trunk sinks over the first quarter pass and holds steady height and speed across passes (O(1) waypoints: 0, 0.25, 0.5, far).
    assert.equal(course.points.length, 4);
    assertNear(numberOf(course.points[2]!.shift?.z), 0.5 * 1.1 * size, "half-pass stride", 1e-12);
    assertNear(numberOf(course.points[2]!.shift?.y), -0.03 * size, "sink", 1e-12);
    assertNear(numberOf(course.points[3]!.shift?.z), (2 + 0.75) * 1.1 * size, "total advance", 1e-12);
    assertNear(numberOf(course.points[3]!.shift?.y), -0.03 * size, "end sink", 1e-12);
    const half = course.points[2]!;
    const finish = course.points[3]!;
    // Resolve the shared pendulum once to one second per pass, so each point's time reads in passes.
    const cycle = findStatement(walk, "way/steps/way/pass", "cycle");
    const bound = cycle.period.least;
    assert.ok(typeof bound === "object" && bound.type === "shared");
    assert.deepEqual(bound.number, animalGait("walk", size).period);
    Object.defineProperty(bound, "number", { value: 1 });
    const clock = secondsOf(walk);
    const startPass = clock(half.at ?? assert.fail("no trunk time after half a pass"));
    assert.equal(startPass, 0.5);
    const endPass = clock(finish.at ?? assert.fail("no final trunk time"));
    assert.equal(endPass, 2.75);
    assert.equal(clock("end"), endPass);
    // The first full pass is inside the straight segment from there to the last foot's finish.
    const atFirstPass = (axis: "y" | "z"): number => {
      const start = numberOf(half.shift?.[axis]);
      return start + (numberOf(finish.shift?.[axis]) - start) * (1 - startPass) / (endPass - startPass);
    };
    assertNear(atFirstPass("z"), 1.1 * size, "first-pass stride", 1e-12);
    assertNear(atFirstPass("y"), -0.03 * size, "first-pass sink", 1e-12);
    const { members } = cycle;
    assert.equal(members.length, 4);
    for (const { statements } of members) {
      const stand = statements.find((one) => one.type === "relation");
      assert.ok(stand?.type === "relation");
      assertNear(numberOf(stand.begin?.clear), 0.08 * size, "lift before landing", 1e-12);
      assertNear(numberOf(stand.end?.clear), 0.08 * size, "lift after release", 1e-12);
    }
  }
});

test("AutoMovieMotionAnimal.does spin steps all four feet with positive contact spans and closing symmetry", (): void => {
  const spin = AutoMovieMotionAnimal.does({
    id: "spin", from: STAGE_START, body: "horse", trunk: TRUNK, ground: GROUND,
    size: 1.5, feet: AutoMovieMotionAnimal.FEET, what: "spin",
  });
  const second = secondsOf(spin, "way/feet/way");
  const relations = flatten(spin.statements).filter((one) => one.type === "relation");
  const landings = findStatement(spin, "way/feet/way", "group").statements.flatMap((one) =>
    one.type === "goal" && one.aim.type === "frame" ? [one.aim] : []);
  assert.equal(landings.length, 1);
  const clock = secondsOf(spin);
  const yaws =[11.25, 33.75, 56.25, 78.75, 90];
  const span = relations.map(({ during }) => ({
    start: second(during.from), end: during.to ? second(during.to) : Infinity,
  }));
  let before = 0;
  for (const { name, trunk } of AutoMovieMotionAnimal.ACTS.spin.beats) {
    const after = clock(name);
    const middle = (before + after) / 2;
    const standing = span.filter(({ start, end }) => start <= middle && middle < end);
    assert.ok(standing.length >= 3, name);
    if (trunk) {
      const index = Number(name.slice(4));
      assertNear(after, 0.35 * index, name);
      assert.equal(trunk.yaw, yaws[index - 1]);
    }
    before = after;
  }
  for (let index = 1; index <= 5; ++index) assertNear(clock("step" + index), index * 0.35, "step");
  for (const foot of AutoMovieMotionAnimal.FEET) {
    const footContacts = relations.filter((statement) =>
      statement.type === "relation" && JSON.stringify(statement.b) === JSON.stringify(facing(onPart("horse", foot))));
    assert.ok(footContacts.length >= 3, `spin emitted fewer than 3 contacts for ${foot}`);
    for (const { during } of footContacts)
      if (during.to) assert.ok(second(during.to) > second(during.from), `${foot} has a non-positive stand`);
    const last = footContacts.at(-1)!;
    // The right fore foot comes down with the last beat, as a goal. The others already stand and stay to the end.
    const landing = landings.find(({ frame }) => JSON.stringify(frame) === JSON.stringify(facing(onPart("horse", foot))));
    assert.equal(landing !== undefined, foot === "rightFore");
    if (landing === undefined) assert.deepEqual(last.during.to, { type: "instant", id: "@Animal/end" });
    const foothold = landing?.in ?? last.a;
    assert.ok(foothold.type === "carried" && foothold.frame.type === "carried" && foothold.frame.to.type === "offset");
    const yaw = foothold.frame.to.by.rotation.turns?.find(({ axis }) => axis === "y");
    assert.equal(numberOf(yaw?.degrees), 90, `${foot} closes at a quarter turn`);
  }
});

test("a rhythm of joints is one wave from the begin of the act to its end, which no key of a joint unrolls", (): void => {
  const act = AutoMovieMotionAnimal.does({
    id: "wags", from: STAGE_START, body: "horse", trunk: TRUNK, ground: GROUND, size: 1.5, feet: AutoMovieMotionAnimal.FEET,
    what: { others: STAY, beats: [{ name: "ready", arrives: 0.4 }, { name: "calm", arrives: 1 }], swings: { joints: { "tail.abduction": 40, jaw: -8 }, period: 0.25, ramp: 0.1 } },
  });
  assert.equal(flatten(act.statements).some(({ type }) => type === "keys"), false);
  const wave = findStatement(act, "way/swings/way/lies", "addition");
  assert.deepEqual(wave.on, [
    { type: "coordinate", coordinate: { body: "horse", of: "tail", axis: "abduction" }, factor: 40 },
    { type: "coordinate", coordinate: { body: "horse", of: "jaw" }, factor: -8 },
  ]);
  assert.deepEqual(wave.law, { type: "wave", period: 0.25, sines: [{ amplitude: 1, phase: 0 }] });
  assert.equal(wave.ramp, 0.1);
  const bounds = (name: string) => findStatement(act, `way/swings/${name}`, "instant").bounds?.at(-1)?.after;
  assert.deepEqual([bounds("begin"), bounds("end")], [{ type: "instant", id: "@Animal/begin" }, { type: "instant", id: "@Animal/end" }]);
});

test("a spin begins and ends at rest, so its first and last turns are the smallest", (): void => {
  assert.deepEqual(AutoMovieMotionAnimal.ACTS.spin.over, ["leftHind", "rightHind"]);
  const act = AutoMovieMotionAnimal.does({
    id: "spin", from: STAGE_START, body: "horse", trunk: TRUNK, ground: GROUND,
    size: 1.5, feet: AutoMovieMotionAnimal.FEET, what: "spin",
  });
  const { course } = findStatement(act, "way/trunk/way/goes", "path");
  assert.ok(course.type === "points" && course.attitude.type === "keyed");
  const yaws = course.attitude.keys.map(({ rotation }) =>
    numberOf(rotation.turns?.find(({ axis }) => axis === "y")?.degrees ?? 0));
  const turns = yaws.slice(1).map((yaw, index) => yaw - yaws[index]!);
  assert.equal(turns.reduce((all, one) => all + one, 0), 90);
  const between = Math.min(...turns.slice(1, -1));
  for (const turn of [turns[0]!, turns.at(-1)!]) assert.ok(turn > 0 && turn <= between / 2, JSON.stringify(turns));
});

test.each([[1, undefined], [-1, "mirror"]] as const)("a spin steps round by a quarter to its side (%d) and lands each beat at its moment without a jump", (side, symmetry): void => {
  const walker = placeWalker({ id: "horse", legs: 4, height: 0.52, speed: 0 });
  const { rig } = walker;
  assert.ok(rig.type === "rig");
  // The legs of a walker stand in pairs from the front, the left one first.
  const named = (id: string): string => (id.startsWith("foot") ? AutoMovieMotionAnimal.FEET[Number(id.slice(4))]! : id);
  const legs = ["thigh", "shank", "hip", "knee"].flatMap((part) => [[`${part}0`, `${part}1`], [`${part}2`, `${part}3`]] as const);
  const horse = {
    ...walker,
    rig: {
      ...rig, sites: rig.sites!.map((site) => ({ ...site, id: named(site.id) })),
      symmetries: [{
        id: "mirror", map: { type: "mirror" as const, point: ORIGIN, normal: { x: 1, y: 0, z: 0 } },
        parts: [...legs, ["leftFore", "rightFore"], ["leftHind", "rightHind"]].flatMap(([a, b]) => [{ from: a!, to: b! }, { from: b!, to: a! }]),
        values: [0, 1, 2, 3].map((leg) => ({ coordinate: { of: `hip${leg}`, axis: "spread" }, factor: -1, offset: 0 })),
      }],
    },
  };
  const played = playActs({
    seconds: animalActLasts("spin") + 0.4,
    bodies: [placeBox({ id: "ground", half: { x: 2, y: 0.5, z: 2 }, mass: null, at: { x: 0, y: -0.5, z: 0 } }), horse],
    statements: [AutoMovieMotionAnimal.does({
      id: "spins", from: STAGE_START, body: "horse", trunk: onPart("horse"), ground: GROUND, size: 0.52, feet: AutoMovieMotionAnimal.FEET, what: "spin",
      ...(symmetry === undefined ? {} : { symmetry }),
    })],
  }, (failed) => JSON.stringify(AutoMovieMotionAnimal.ACTS.spin.beats.map(({ name }) => {
    const second = failed.second(`spins/${name}`);
    const pose = failed.pose("horse", second, "left");
    const [left, right] = ["leftHind", "rightHind"].map((id) => pose(id).position);
    const body = failed.motion.bodies.find((one) => one.id === "horse")!;
    const hips = body.rig.coordinates.flatMap(({ of, axis }, index) => {
      if (axis !== "spread") return [];
      const curve = failed.motion.curves[body.coordinates[index]!];
      if (!curve) return [];
      const cut = curve.times.findIndex((time) => time >= second);
      if (cut < 0) return [];
      const start = Math.max(0, cut - 2);
      return [{ of, times: Array.from(curve.times.subarray(start, cut + 3)),
        cubics: Array.from(curve.coefficients.subarray(4 * start, 4 * (cut + 2))) }];
    });
    return { name, second, hips, trunk: pose(null), hindMidpoint: {
      x: (left!.x + right!.x) / 2, z: (left!.z + right!.z) / 2,
    }, feet: AutoMovieMotionAnimal.FEET.map((site) => pose(site).position) };
  })));
  const beats = AutoMovieMotionAnimal.ACTS.spin.beats.map(({ name }) => played.second(`spins/${name}`));
  assertActJoins(played, "horse", [null, ...AutoMovieMotionAnimal.FEET],
    AutoMovieMotionAnimal.ACTS.spin.beats.map(({ name }) => `spins/${name}`));
  const end = played.second("spins/end");
  for (let index = 1; index <= 5; ++index)
    assertNear(played.second("spins/step" + index), index * 0.35, "original trunk beat");
  assert.ok(end > 0.5, "the turn lasts through its beats");
  assertNear(beats.at(-1)!, end, "the last step ends the turn");
  const left = played.frame("horse", null, end / 2, "left").position;
  const right = played.frame("horse", null, end / 2).position;
  assertNear(AutoMovieGeometryMath.hypot(left.x - right.x, left.y - right.y, left.z - right.z), 0, "trunk halfway through the turn");
  for (const [index, second] of beats.entries()) {
    assert.ok(second > (beats[index - 1] ?? 0), `beat ${index}`);
    const [a, b] = [played.frame("horse", null, second, "left").position, played.frame("horse", null, second).position];
    assertNear(AutoMovieGeometryMath.hypot(a.x - b.x, a.y - b.y, a.z - b.z), 0, `trunk at beat ${index}`);
  }
  const { rotation } = played.frame("horse", null, beats.at(-1)!);
  const { x, y, z, w } = AutoMovieGeometryQuaternion.multiply(
    played.frame("horse", null, end).rotation, AutoMovieGeometryQuaternion.inverse(played.frame("horse", null, 0).rotation),
  );
  const yaw = AutoMovieGeometryMath.atan2(2 * (x * z + w * y), 1 - 2 * (x * x + y * y)) * 180 / Math.PI;
  assert.ok(side * yaw > 45, `turn from the initial direction: ${yaw}`);
  assertNear((2 * AutoMovieGeometryMath.atan2(rotation.y, rotation.w) * 180) / Math.PI, 90 * side, "a quarter to its side", 4);
});

test("an act through a symmetry of the body goes to the other side with the other limb", (): void => {
  const limb = (side: "left" | "right", x: number) => ({
    link: { id: `${side}Bar`, mass: { mass: 0.2, centre: ORIGIN, moments: { x: 1e-4, y: 1e-4, z: 1e-4 }, products: ORIGIN }, solids: [] },
    joint: {
      id: side, parent: "trunk", child: `${side}Bar`, frame: { position: { ...ORIGIN, x }, rotation: LEVEL },
      motion: { type: "axes" as const, axes: [{ id: "a", motion: "turn" as const, direction: { x: 0, y: 1, z: 0 }, range: { least: -90, most: 90 }, rest: 0 }] },
    },
  });
  const [left, right] = [limb("left", 0.1), limb("right", -0.1)];
  const twin = {
    id: "twin", start: { in: { type: "world" as const }, place: { position: ORIGIN, rotation: LEVEL } },
    rig: {
      type: "rig" as const, id: "twin",
      links: [{ id: "trunk", mass: { mass: 1, centre: ORIGIN, moments: { x: 0.01, y: 0.01, z: 0.01 }, products: ORIGIN }, solids: [] }, left.link, right.link],
      joints: [left.joint, right.joint],
      symmetries: [{
        id: "mirror", map: { type: "mirror" as const, point: ORIGIN, normal: { x: 1, y: 0, z: 0 } },
        parts: [{ from: "leftBar", to: "rightBar" }, { from: "rightBar", to: "leftBar" }, { from: "left", to: "right" }, { from: "right", to: "left" }],
        values: [{ coordinate: { of: "left" }, factor: -1, offset: 0 }, { coordinate: { of: "right" }, factor: -1, offset: 0 }],
      }],
    },
  };
  const end = (symmetry?: string) => {
    const played = playActs({
      seconds: 1, gravity: 0, bodies: [twin],
      statements: [AutoMovieMotionAnimal.does({
        id: "turns", from: STAGE_START, body: "twin", trunk: onPart("twin"), ground: { type: "world" }, size: 0.5, feet: [],
        what: { others: [], beats: [{ name: "done", arrives: 0.8, trunk: { x: 0.2, z: 0.4, yaw: 30 }, bends: { left: 25 } }] },
        ...(symmetry === undefined ? {} : { symmetry }),
      })],
    });
    const { position, rotation } = played.frame("twin", null, 0.8);
    return { position, rotation, turned: rotation.y / rotation.w, left: played.value("twin", "left", 0.8), right: played.value("twin", "right", 0.8) };
  };
  // A turn by 30 degrees about +Y has the sine and the cosine of 15 degrees in its quaternion.
  const half = 2 - Math.sqrt(3);
  for (const [side, answer] of [[1, end()], [-1, end("mirror")]] as const) {
    // The declared body length is 0.5 m. Measure the composed displacement
    // and full turn as well as the two tighter coordinate constraints.
    assert.ok(AutoMovieGeometryTolerance.withinPosition(answer.position, { x: side * 0.1, y: 0, z: 0.2 }, 0.5));
    assert.ok(AutoMovieGeometryTolerance.withinRotation(answer.rotation, { x: 0, y: side * half, z: 0, w: 1 }));
    assertNear(answer.position.x, side * 0.1, `aside ${side}`);
    assertNear(answer.position.z, 0.2, `ahead ${side}`);
    assertNear(answer.turned, side * half, `turn ${side}`);
    assertNear(answer.left, side === 1 ? 25 : 0, `left ${side}`, 0.6);
    assertNear(answer.right, side === 1 ? 0 : -25, `right ${side}`, 0.6);
  }
});
