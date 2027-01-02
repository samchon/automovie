import type { AutoMovieBodySide, IAutoMovieStagingGroup } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { at } from "../../../internal/statement/at";
import { facing } from "../../../internal/statement/facing";
import { onPart } from "../../../internal/statement/onPart";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { courseGoals } from "../../../internal/test/staging/courseGoals";
import { drawnAbout } from "../../../internal/test/staging/drawnAbout";
import { numberOf } from "../../../internal/test/staging/numberOf";
import { readSupports } from "../../../internal/test/staging/readSupports";
import { secondsOf } from "../../../internal/test/staging/secondsOf";
import { sharedDraws } from "../../../internal/test/staging/sharedDraws";
import { AutoMovieMotionJump } from "./AutoMovieMotionJump";

const FEET = ["leftHeel", "leftToePads", "rightHeel", "rightToePads"];
const SOLES = ["leftSole", "rightSole"];

/** Off both feet onto both. */
const BOTH = {
  id: "jumps", from: STAGE_START, body: "a", still: 0.2, sinks: 0.3, pushes: 0.25, flight: 0.36, ahead: 0.4,
  low: { hips: { y: -0.2, z: -0.1 }, chest: { z: 0.04 } },
  absorbed: { hips: { y: -0.18, z: -0.12 }, chest: { z: 0.03 } },
  absorbs: 0.3, stands: 0.5,
} as const;

/** Off the right foot after a step onto it. */
const ONE = {
  id: "hop", from: STAGE_START, body: "a", still: 0.3, sinks: 0.14, pushes: 0.3, flight: 0.4, ahead: 0.5,
  low: { hips: { y: -0.215, z: -0.054 }, chest: { z: 0.0455 } },
  absorbed: { hips: { y: -0.215, z: -0.15 }, chest: { z: 0.032 } },
  absorbs: 0.3, stands: 0.5,
  step: { free: "left", z: 0.4, loads: 0.35, passes: 0.18, plants: 0.17, lift: 0.11, landingShare: 0.45, airBends: { hip: 90, knee: 90 } },
} as const;

test("a one-foot jump shifts hips over the bearing feet and bends the airborne leg against the hips", (): void => {
  const group = AutoMovieMotionJump.jump(ONE);
  const way = group.statements.find((statement) => statement.type === "group" && statement.id === "way")!;
  assert.equal(way.type, "group");
  const goals = way.statements.filter((statement) => statement.type === "goal");
  const atMoment = (name: string) => goals.filter(({ when }) => when.type === "moment" && when.at.type === "instant" && when.at.id === `@Passage/${name}`);
  // Loads and plants place the hips frame over the bearing contacts (zero mass or support-balance goals).
  assert.ok(atMoment("loads").some(({ aim }) => aim.type === "frame" && aim.frame.type === "body" && aim.frame.frame === undefined));
  assert.ok(atMoment("plants").some(({ aim }) => aim.type === "frame" && aim.frame.type === "body" && aim.frame.frame === undefined));
  assert.equal(goals.some(({ aim }) => aim.type === "frame" && aim.frame.type === "mass"), false);
  assert.equal(goals.some(({ aim }) => aim.type === "measure" && aim.measure.type === "support"), false);
  // At `air`, the free leg is declared by joint bends rather than a ground-frame height.
  const air = atMoment("air");
  assert.ok(air.some(({ aim }) => aim.type === "measure" && aim.measure.type === "coordinate" && aim.measure.coordinate.of === "leftUpperLeg"));
  assert.ok(air.some(({ aim }) => aim.type === "measure" && aim.measure.type === "coordinate" && aim.measure.coordinate.of === "leftLowerLeg"));
  assert.equal(air.some(({ aim }) => aim.type === "frame" && aim.frame.type === "body" && aim.frame.frame === "leftSole"), false);
  // Both airborne bends name the free leg's joints and their flexion values; changing one
  // named joint leaves the other one alone.
  const bendsAt = (input: AutoMovieMotionJump.IJump): readonly (readonly [string, string | undefined, unknown, unknown])[] => {
    const group = AutoMovieMotionJump.jump(input);
    const groupWay = group.statements.find((statement) => statement.type === "group" && statement.id === "way");
    assert.ok(groupWay?.type === "group");
    return groupWay.statements.flatMap((statement) => {
      if (statement.type !== "goal" || statement.when.type !== "moment" || statement.when.at.type !== "instant" ||
          statement.when.at.id !== "@Passage/air" || statement.aim.type !== "measure" || statement.aim.measure.type !== "coordinate") return [];
      const { of, axis } = statement.aim.measure.coordinate;
      return [[of, axis, statement.aim.within.least, statement.aim.within.most] as const];
    });
  };
  assert.deepEqual(bendsAt(ONE), [
    ["leftUpperLeg", "flexion", 90, 90],
    ["leftLowerLeg", "flexion", 90, 90],
  ]);
  assert.deepEqual(bendsAt({ ...ONE, step: { ...ONE.step, airBends: { hip: 90, knee: 60 } } }), [
    ["leftUpperLeg", "flexion", 90, 90],
    ["leftLowerLeg", "flexion", 60, 60],
  ]);
  assert.deepEqual(bendsAt({ ...ONE, step: { ...ONE.step, airBends: { hip: 60, knee: 90 } } }), [
    ["leftUpperLeg", "flexion", 60, 60],
    ["leftLowerLeg", "flexion", 90, 90],
  ]);
});

test("a two-foot jump omits step moments and airborne free-leg bends, and applies non-zero turns at land", (): void => {
  const group = AutoMovieMotionJump.jump({ ...BOTH, turns: 1 });
  const moments = new Set(group.statements.filter((statement) => statement.type === "instant").map(({ id }) => id));
  for (const stepMoment of ["loads", "passes", "plants"]) assert.equal(moments.has(stepMoment), false);
  for (const jumpMoment of ["still", "low", "takeoff", "air", "land", "absorbed", "stood", "end"]) assert.equal(moments.has(jumpMoment), true);
  const way = group.statements.find((statement) => statement.type === "group" && statement.id === "way")!;
  assert.equal(way.type, "group");
  const goals = way.statements.filter((statement) => statement.type === "goal");
  // No free-leg bends at `air` when jumping off both feet; root holds authored apex height independent of flight duration.
  const air = goals.filter(({ when }) => when.type === "moment" && when.at.type === "instant" && when.at.id === "@Passage/air");
  assert.equal(air.filter(({ aim }) => aim.type === "measure" && aim.measure.type === "coordinate").length, 0);
  assert.equal(air.filter(({ aim }) => aim.type === "frame" && aim.frame.type === "body" && aim.frame.frame === undefined).length, 1);
  // Non-zero turns produce a frame goal at `land` approaching from `takeoff`.
  const turnGoal = goals.find(({ when, aim }) =>
    when.type === "moment" && when.at.type === "instant" && when.at.id === "@Passage/land" && aim.type === "frame" && aim.turns !== undefined);
  assert.notEqual(turnGoal, undefined);
  assert.deepEqual(turnGoal?.approach?.from, { type: "instant", id: "@Passage/takeoff" });
  if (turnGoal?.aim.type === "frame") {
    assert.deepEqual(turnGoal.aim.turns, { axis: { x: 0, y: 1, z: 0 }, count: 1 });
  }
});

test("authored apex height and flight duration vary independently with zero gravity coupling", (): void => {
  const airRoot = (input: AutoMovieMotionJump.IJump) => {
    const group = AutoMovieMotionJump.jump(input);
    const clock = secondsOf(group);
    const root = courseGoals(group, "a").frame("air");
    assert.ok(root.hold?.y?.type === "held");
    return {
      flight: clock("land") - clock("takeoff"),
      airMid: clock("air") - clock("takeoff"),
      apexY: root.hold.y.value,
    };
  };
  const base = airRoot({ ...BOTH, apex: 0.3, flight: 0.4 });
  const higher = airRoot({ ...BOTH, apex: 0.55, flight: 0.4 });
  const longer = airRoot({ ...BOTH, apex: 0.3, flight: 0.8 });
  // Changing apex with flight fixed leaves airtime unchanged and moves the authored apex height.
  assertNear(higher.flight, base.flight, "fixed flight", 1e-9);
  assertNear(higher.airMid, base.airMid, "fixed midpoint", 1e-9);
  assert.notDeepEqual(higher.apexY, base.apexY);
  // Changing flight with apex fixed moves airtime and leaves the authored apex height unchanged.
  assertNear(longer.flight, 0.8, "changed flight", 1e-9);
  assertNear(longer.airMid, 0.4, "changed midpoint", 1e-9);
  assert.deepEqual(longer.apexY, base.apexY);
});

test("the free toes keep the share of the hip centering that the landing foot does not take, and a drawn step or share is one for all its places", (): void => {
  const jump = (step: Partial<AutoMovieMotionJump.IStep>, ahead: AutoMovieMotionJump.IJump["ahead"]) =>
    AutoMovieMotionJump.jump({ ...ONE, ahead, step: { ...ONE.step, ...step } });
  const plants = courseGoals(jump({}, 0.5), "a").at("plants").flatMap(({ aim }) =>
    aim.type === "frame" && aim.frame.type === "body" && aim.in.type === "between" ? [aim.in.members] : []);
  assert.deepEqual(plants.map((members) => members.map(({ frame, weight }) => [frame, numberOf(weight)])), [
    [[facing(onPart("a", "leftToePads")), 0.55], [facing(onPart("a", "rightSole")), 0.45]],
  ]);
  assert.deepEqual(sharedDraws(jump({ z: drawnAbout(0.4), landingShare: drawnAbout(0.45) }, drawnAbout(0.5))), new Map([
    [0.4, "@Passage/step"], [0.45, "@Passage/landingShare"], [0.5, "@Passage/ahead"],
  ]));
});

function assertFlight(group: IAutoMovieStagingGroup): void {
  const moments = group.statements.filter((one) => one.type === "instant");
  const takeoff = at("@Passage/takeoff");
  assert.deepEqual(moments.find(({ id }) => id === "air")?.bounds, [
    { after: takeoff, least: 0 },
    { after: { type: "between", from: takeoff, to: at("@Passage/land"), share: 0.5 }, least: 0, most: 0 },
  ]);
  const land = moments.find(({ id }) => id === "land")?.bounds;
  assert.deepEqual(land?.filter(({ prefers }) => prefers === undefined), [{ after: at("@Passage/air"), least: 0 }]);
  assert.deepEqual(land?.filter(({ prefers }) => prefers !== undefined), [{ after: takeoff, least: 0, prefers: 0.36 }]);
}

test("both feet push off with their toes last, bear nothing in the air and land together", (): void => {
  const jump = AutoMovieMotionJump.jump(BOTH);
  const { beats, sites, delay } = readSupports(jump, "a");
  assert.deepEqual(beats, ["begin", "still", "low", "takeoff", "air", "land", "absorbed", "stood", "end"]);
  assert.deepEqual(beats.map(sites), [FEET, FEET, ["leftToePads", "rightToePads"], [], [], SOLES, SOLES, SOLES, SOLES]);
  assert.deepEqual(beats.slice(1, 4).map(delay), [0.2, 0.3, 0.25]);
  assertFlight(jump);
});

test.each([["left", "right"], ["right", "left"]] as const)("a jump with the %s foot free gives the other one the weight before it leaves, and both land together", (free, bears): void => {
  const { beats, sites } = readSupports(AutoMovieMotionJump.jump({ ...ONE, step: { ...ONE.step, free } }), "a");
  assert.deepEqual(beats, ["begin", "still", "loads", "passes", "plants", "low", "takeoff", "air", "land", "absorbed", "stood", "end"]);
  const rear = [`${free}Heel`, `${free}ToePads`];
  assert.deepEqual(beats.map(sites), [
    FEET, FEET, rear, rear, [`${free}ToePads`, `${bears}Heel`, `${bears}ToePads`].sort(), [`${bears}ToePads`], [], [], SOLES, SOLES, SOLES, SOLES,
  ]);
});

test("a jump that goes on from another act counts its footholds from the stated stand, and from its begin without one", (): void => {
  const landings = (stood?: typeof STAGE_START) => {
    const { way } = readSupports(AutoMovieMotionJump.jump({ ...BOTH, from: { type: "instant", id: "waits/end" }, ...(stood === undefined ? {} : { stood }) }), "a");
    return way.statements.flatMap((one) => {
      if (one.type !== "relation" || one.during.from.type !== "instant" || one.during.from.id !== "@Passage/land") return [];
      assert.ok(one.a.type === "carried" && one.a.to.type === "aligned" && one.a.to.place.type === "held");
      return [one.a.to.place.at];
    });
  };
  assert.deepEqual(landings(STAGE_START), [STAGE_START, STAGE_START]);
  assert.deepEqual(landings(), [at("@Passage/begin"), at("@Passage/begin")]);
});

test("a foot that kicks sets out for the ground only once the other act has done with it", (): void => {
  const approaches = (kicks?: AutoMovieBodySide) =>
    readSupports(AutoMovieMotionJump.jump({ ...BOTH, ...(kicks === undefined ? {} : { kicks }) }), "a").way.statements
      .flatMap((one) => one.type === "relation" && JSON.stringify(one.during.from) === JSON.stringify(at("@Passage/land")) ? [one.begin?.approach?.from] : []);
  assert.deepEqual(approaches(), [at("@Passage/takeoff"), at("@Passage/takeoff")]);
  assert.deepEqual(approaches("right"), [at("@Passage/takeoff"), at("@Passage/air")]);
});

test("calling off the push cuts both contacts and goals while leaving the clock available", () => {
  const jump = AutoMovieMotionJump.jump({ ...BOTH, until: { ...STAGE_START, offset: 0.6 } });
  const { way } = readSupports(jump, "a");
  assert.deepEqual(way.until, { type: "instant", id: "start", offset: 0.6 });
  const second = secondsOf(jump);
  assert.ok(second("low") < 0.6 && 0.6 < second("takeoff"));
  assertFlight(jump);
});

test.each([BOTH, ONE])("a step moves the crouch and both landing sites together ($id)", (input) => {
  const { way } = readSupports(AutoMovieMotionJump.jump(input), "a");
  const landing = way.statements.filter((entry) => entry.type === "relation")
    .filter(({ during }) => during.from.type === "instant" && during.from.id === "@Passage/land");
  assert.equal(landing.length, 2);
  const ahead = input.id === "hop" ? 0.9 : 0.4;
  for (const { a } of landing) {
    assert.ok(a.type === "carried" && a.to.type === "aligned" && a.to.place.type === "held");
    const offset = a.to.place.frame;
    assert.ok(offset.type === "offset");
    const z = offset.shift?.z;
    assert.ok(z && typeof z === "object" && z.type === "length");
    assert.deepEqual(z.from, onPart("a"));
    assert.deepEqual(z.to, onPart("a", "leftSole"));
    assertNear(numberOf(z.share), ahead, "foothold in legs");
  }
  const goals = way.statements.filter((one) => one.type === "goal");
  for (const [beat, depth, reach] of [
    ["low", input.id === "hop" ? -0.215 : -0.2, input.id === "hop" ? 0.346 : -0.1],
    ["absorbed", input.id === "hop" ? -0.215 : -0.18, input.id === "hop" ? 0.75 : 0.28],
  ] as const) {
    const root = goals.find(({ when, aim }) => when.type === "moment" && when.at.type === "instant" &&
      when.at.id === `@Passage/${beat}` && aim.type === "frame" && aim.frame.type === "body" && aim.frame.frame === undefined);
    assert.ok(root?.aim.type === "frame");
    for (const [axis, expected] of [["y", depth], ["z", reach]] as const) {
      const held = root.aim.hold?.[axis];
      assert.ok(held?.type === "held" && typeof held.value === "object" &&
        "type" in held.value && held.value.type === "length");
      assertNear(numberOf(held.value.share), expected, `${beat} along ${axis} in legs`);
    }
  }
});
