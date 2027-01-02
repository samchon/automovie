import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { AutoMovieBodySide, IAutoMovieStagingGroup } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { at } from "../../../internal/statement/at";
import { facing } from "../../../internal/statement/facing";
import { onPart } from "../../../internal/statement/onPart";
import { GROUND } from "../../../internal/test/staging/GROUND";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertActJoins } from "../../../internal/test/staging/assertActJoins";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { checkVaried } from "../../../internal/test/staging/checkVaried";
import { courseGoals } from "../../../internal/test/staging/courseGoals";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { drawnAbout } from "../../../internal/test/staging/drawnAbout";
import { numberOf } from "../../../internal/test/staging/numberOf";
import { placeStrider } from "../../../internal/test/staging/placeStrider";
import { playActs } from "../../../internal/test/staging/playActs";
import { readSupports } from "../../../internal/test/staging/readSupports";
import { secondsOf } from "../../../internal/test/staging/secondsOf";
import { sharedDraws } from "../../../internal/test/staging/sharedDraws";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { velocityAt } from "../../../internal/test/staging/velocityAt";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionReach } from "../../../primitives/target/AutoMovieMotionReach";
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

describe("What a body on two legs does of it", (): void => {
  useStageCompiler();
  // The massless arms are outside every support, goal and chain of this motion.
  const body = placeStrider("a");
  assert.ok(body.rig.type === "rig");
  const strider = {
    ...body,
    rig: {
      ...body.rig,
      links: body.rig.links.filter(({ id }) => !id.endsWith("Arm")),
      joints: (body.rig.joints ?? []).filter(({ child }) => !child.endsWith("Arm")),
      sites: (body.rig.sites ?? []).filter(({ id }) => !id.endsWith("Palm")),
    },
  };
  // Root to sole in the rest pose, including the offset of the hip and the middle of the sole.
  const LEG: number = Math.sqrt(0.09 * 0.09 + 0.9 * 0.9 + 0.03 * 0.03);

  test.each(["body", "occurrence"] as const)("a flight drawn per %s keeps both halves equal and both landing places fixed", (per) => {
    const { actOf, aside, secondOf, span } = checkVaried;
    checkVaried({
      seconds: 2.3, body: (who) => aside(who, placeStrider(who)),
      numbers: { flight: { ...span(BOTH.flight, "takeoff", "land"), per } },
      act: (who, { flight }) => [AutoMovieMotionJump.jump({ ...BOTH, id: actOf(who), body: who, flight })],
      holds: (played, who) => {
        const time = (name: string) => secondOf(played, who, name);
        const start = played.pose(who, 0);
        assertActJoins(played, who, [null, ...SOLES], ["takeoff", "air", "land"].map((beat) => `${actOf(who)}/${beat}`));
        const height = (beat: string) => played.frame(who, null, time(beat)).position.y;
        assertNear(time("air"), (time("takeoff") + time("land")) / 2, "mid-flight");
        assert.ok(height("low") < start(null).position.y - 0.1);
        assert.ok(height("air") > start(null).position.y + 0.05);
        for (const beat of ["land", "absorbed", "stood"]) {
          const pose = played.pose(who, time(beat));
          for (const sole of SOLES) {
            const rest = start(sole).position;
            assertNear(distanceOf(pose(sole).position, { ...rest, z: rest.z + BOTH.ahead * LEG }), 0, who + " " + sole + " at " + beat);
          }
        }
      },
    });
  });

  /** Compare the played clock and support changes with the original cut, including both speeds. */
  function jumpDetails(played: ReturnType<typeof playActs>): string {
    const index = played.motion.bodies.findIndex(({ id }) => id === "a");
    const beats = played.motion.instants.flatMap(({ statement: { path }, second }) =>
      path.length === 2 && (path[0] === "jumps" || path[0] === "hop") ? [{ name: path[1], second }] : []);
    const times = new Set([0.2, 0.6]);
    for (const { name, second } of beats)
      if (second !== null && (name === "takeoff" || name === "land")) times.add(second);
    const states = Array.from(times, (second) => (["left", "right"] as const).map((side) => {
      const sample = played.reader.read({ second, side, rates: true });
      const body = sample.bodies[index];
      if (body?.type !== "present") return { second, side, absent: true };
      const pose = played.pose("a", sample);
      return {
        second, side, root: pose(null).position, velocity: body.velocities?.slice(0, 3),
        feet: FEET.map((name) => pose(name).position), rates: body.rates?.slice(),
      };
    }));
    return JSON.stringify({ beats, states });
  }

  test.each([false, true])("it sinks, goes up, kicks in the air and lands on its footholds without a jump of its place (ground %s)", (ground): void => {
    const played = playActs({
      bodies: ground ? [GROUND, strider] : [strider],
      statements: [
        AutoMovieMotionJump.jump({ ...BOTH, kicks: "right" }),
        AutoMovieMotionReach.bring({
          id: "kicks", from: { type: "instant", id: "jumps/takeoff" }, end: onPart("a", "rightSole"),
          target: worldAt({ x: -0.1, y: 0.55, z: 0.45 }), arrives: { type: "instant", id: "jumps/air" }, stance: UNSTATED,
        }),
      ],
    }, jumpDetails);
    for (const [name, second] of [["still", 0.2], ["low", 0.5], ["takeoff", 0.75], ["air", 0.93], ["land", 1.11], ["absorbed", 1.41], ["stood", 1.91], ["end", 1.91]] as const)
      assertNear(played.second(`jumps/${name}`), second, name);
    const height = (second: number): number => played.frame("a", null, second).position.y;
    assertActJoins(played, "a", [null, ...SOLES], ["jumps/takeoff", "jumps/air", "jumps/land"]);
    assertNear(height(0.2), height(0), "waits before sinking");
    assert.ok(height(0.5) < height(0) - 0.1, "sinks into crouch at low");
    assert.ok(height(0.93) > height(0) + 0.05, "rises in flight at air");
    assert.ok(played.frame("a", "rightSole", 0.93).position.y > 0.35, "the foot that kicks is free for the other act until air");
    for (const second of [0.5, 0.75, 1.11, 1.41])
      assertNear(distanceOf(played.frame("a", null, second, "left").position, played.frame("a", null, second).position), 0, `continuity at ${second}`, 0.005);
    for (const second of [1.11, 1.41, 1.91])
      for (const sole of SOLES)
        assertNear(distanceOf(played.frame("a", sole, second).position, { ...played.frame("a", sole, 0).position, z: 0.03 + 0.4 * LEG }), 0, `${sole} on its foothold at ${second}`);
  });

  test("a full left turn in flight goes through the far side and returns facing ahead", () => {
    const played = playActs({
      bodies: [GROUND, strider],
      statements: [AutoMovieMotionJump.jump({ ...BOTH, ahead: 0, turns: 1 })],
    }, jumpDetails);
    const start = played.second("jumps/takeoff"), end = played.second("jumps/land");
    assertActJoins(played, "a", [null, ...SOLES], ["jumps/takeoff", "jumps/air", "jumps/land"]);
    let turn = 0, previous = 0;
    for (let i = 0; i <= 32; ++i) {
      const rotation = played.frame("a", null, start + (end - start) * i / 32).rotation;
      const ahead = AutoMovieGeometryQuaternion.rotateVector(rotation, { x: 0, y: 0, z: 1 });
      const yaw = Math.atan2(ahead.x, ahead.z);
      if (i > 0) turn += Math.atan2(Math.sin(yaw - previous), Math.cos(yaw - previous));
      previous = yaw;
    }
    assertNear(turn * 180 / Math.PI, 360, "signed rotation in flight", 12);
  });

  test.each([["left", "right"], ["right", "left"]] as const)("off one foot, the %s leg goes up with it, and both feet land", (free, bears): void => {
    const played = playActs({
      bodies: [GROUND, strider],
      statements: [AutoMovieMotionJump.jump({ ...ONE, step: { ...ONE.step, free } })],
    }, jumpDetails);
    const [takeoff, air, land, stood] = ["takeoff", "air", "land", "stood"].map((name) => played.second(`hop/${name}`)) as [number, number, number, number];
    const height = (part: string | null, second: number): number => played.frame("a", part, second).position.y;
    assertActJoins(played, "a", [null, ...SOLES], ["hop/takeoff", "hop/air", "hop/land"]);
    assertNear(land - takeoff, 0.4, "duration off the ground");
    assertNear(height(`${bears}ToePads`, takeoff), 0, "the supporting foot pushes off");
    assert.ok(height(`${free}Sole`, takeoff) > 0, "the other leg has already lifted");
    assert.ok(height(`${free}Sole`, air) > height(`${bears}Sole`, air), "it is the higher one in the air");
    const step = 1e-6;
    assert.ok(height(null, takeoff + step) > height(null, takeoff), "upward speed on departure");
    assert.ok(height(null, land - step) > height(null, land), "downward speed on arrival");
    assert.ok(height(null, air) > height(null, takeoff), "the body goes up");
    for (const second of [land, stood])
      for (const sole of SOLES) assertNear(played.frame("a", sole, second).position.z, 0.03 + (0.4 + 0.5) * LEG, `${sole} on its foothold at ${second}`);
    for (const sole of SOLES) assertNear(height(sole, stood), 0, `${sole} finishes planted`);
  });

  function cut(ground: boolean, seconds: number) {
    const played = playActs({
      seconds, bodies: ground ? [GROUND, strider] : [strider],
      statements: [AutoMovieMotionJump.jump({ ...BOTH, until: { ...STAGE_START, offset: 0.6 } })],
    }, jumpDetails);
    const index = played.motion.bodies.findIndex(({ id }) => id === "a");
    const atCut = (side: "left" | "right") => {
      const sample = played.reader.read({ second: 0.6, side, rates: true }).bodies[index];
      assert.ok(sample?.type === "present" && sample.velocities && sample.rates);
      return { frames: sample.frames.slice(), velocities: sample.velocities.slice(), rates: sample.rates.slice() };
    };
    for (const side of ["left", "right"] as const) {
      const state = played.reader.read({ second: 0.6, side, rates: true });
      const sample = state.bodies[index];
      assert.ok(sample?.type === "present" && sample.velocities);
      const speed = velocityAt(played, "a", null, 0.6, side);
      for (const [i, axis] of (["x", "y", "z"] as const).entries())
        assertNear(sample.velocities[i]!, speed[axis], `cut velocity along ${axis} from ${side}`, 0.001);
      if (side === "right")
        assert.ok(Array.from(state.relations).every((i) => played.motion.relations[i]!.statement.path[0] !== "jumps"));
    }
    const left = atCut("left");
    const right = atCut("right");
    const events = played.motion.events.filter(({ statement, kind }) =>
      statement.path[0] === "jumps" && kind !== "instant");
    assert.ok(events.some(({ second, kind }) => second === 0.6 && kind === "end"));
    assert.deepEqual(events.filter(({ second }) => second > 0.6), []);
    assert.ok(played.frame("a", null, 1.1).position.z < 0.2, "no travel to the canceled landing");
    assert.deepEqual(atCut("right"), right);
    assert.deepEqual(atCut("left"), left);
    return played;
  }

  test.each([false, true])("a short horizon cancels travel even when takeoff moves ahead of the cut (ground %s)", (ground): void => {
    cut(ground, 1.4);
  });

  test.each([false, true])("cut in its push, it goes on from there without a jump, and neither takes off nor travels (ground %s)", (ground): void => {
    const played = cut(ground, 2.1);
    assert.ok(played.second("jumps/takeoff") > 0.6);
    const air = played.second("jumps/air");
    assertNear(air - played.second("jumps/takeoff"), played.second("jumps/land") - air, "apex after the cut");
    const place = (second: number, side?: "left") => played.frame("a", null, second, side).position;
    const left = played.frame("a", null, 0.6, "left");
    const right = played.frame("a", null, 0.6);
    assertNear(distanceOf(left.position, right.position), 0, "continuous cut", 0.005);
    assert.ok(place(1.1).y < place(0.6).y, "no launch after the cut");
    assert.deepEqual(played.frame("a", null, 0.6), right);
    assert.deepEqual(played.frame("a", null, 0.6, "left"), left);
  });
});
