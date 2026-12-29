import type { AutoMovieBodySide } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { at } from "../../../internal/statement/at";
import { onPart } from "../../../internal/statement/onPart";
import { sum } from "../../../internal/statement/sum";
import { GROUND } from "../../../internal/test/staging/GROUND";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { checkVaried } from "../../../internal/test/staging/checkVaried";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { numberOf } from "../../../internal/test/staging/numberOf";
import { placeStrider } from "../../../internal/test/staging/placeStrider";
import { playActs } from "../../../internal/test/staging/playActs";
import { readSupports } from "../../../internal/test/staging/readSupports";
import { secondsOf } from "../../../internal/test/staging/secondsOf";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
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
  step: { free: "left", z: 0.4, loads: 0.35, passes: 0.18, plants: 0.17, lift: 0.11, airBends: { hip: 90, knee: 90 } },
} as const;

test("a one-foot jump shifts mass over the bearing feet and bends the airborne leg against the hips", (): void => {
  const group = AutoMovieMotionJump.jump(ONE);
  const way = group.statements.find((statement) => statement.type === "group" && statement.id === "way")!;
  assert.equal(way.type, "group");
  const goals = way.statements.filter((statement) => statement.type === "goal");
  const atMoment = (name: string) => goals.filter(({ when }) => when.type === "moment" && when.at.type === "instant" && when.at.id === `@Passage/${name}`);
  // Loads and plants place the body's mass frame over the bearing contacts, not hips.
  assert.ok(atMoment("loads").some(({ aim }) => aim.type === "frame" && aim.frame.type === "mass"));
  assert.ok(atMoment("plants").some(({ aim }) => aim.type === "frame" && aim.frame.type === "mass"));
  // At `air`, the free leg is declared by joint bends rather than a ground-frame height.
  const air = atMoment("air");
  assert.ok(air.some(({ aim }) => aim.type === "measure" && aim.measure.type === "coordinate" && aim.measure.coordinate.of === "leftUpperLeg"));
  assert.ok(air.some(({ aim }) => aim.type === "measure" && aim.measure.type === "coordinate" && aim.measure.coordinate.of === "leftLowerLeg"));
  assert.equal(air.some(({ aim }) => aim.type === "frame" && aim.frame.type === "body" && aim.frame.frame === "leftSole"), false);
});

test("a two-foot jump omits step moments and airborne free-leg bends, and applies non-zero turns at land", (): void => {
  const group = AutoMovieMotionJump.jump({ ...BOTH, turns: 1 });
  const moments = new Set(group.statements.filter((statement) => statement.type === "instant").map(({ id }) => id));
  for (const stepMoment of ["loads", "passes", "plants"]) assert.equal(moments.has(stepMoment), false);
  for (const jumpMoment of ["still", "low", "takeoff", "air", "land", "absorbed", "stood", "end"]) assert.equal(moments.has(jumpMoment), true);
  const way = group.statements.find((statement) => statement.type === "group" && statement.id === "way")!;
  assert.equal(way.type, "group");
  const goals = way.statements.filter((statement) => statement.type === "goal");
  // No free-leg bends at `air` when jumping off both feet.
  const air = goals.filter(({ when }) => when.type === "moment" && when.at.type === "instant" && when.at.id === "@Passage/air");
  assert.equal(air.length, 0);
  // Non-zero turns produce a frame goal at `land` approaching from `takeoff`.
  const turnGoal = goals.find(({ when, aim }) =>
    when.type === "moment" && when.at.type === "instant" && when.at.id === "@Passage/land" && aim.type === "frame" && aim.turns !== undefined);
  assert.notEqual(turnGoal, undefined);
  assert.deepEqual(turnGoal?.approach?.from, { type: "instant", id: "@Passage/takeoff" });
  if (turnGoal?.aim.type === "frame") {
    assert.deepEqual(turnGoal.aim.turns, { axis: { x: 0, y: 1, z: 0 }, count: 1 });
  }
});

test("both feet push off with their toes last, bear nothing in the air and land together", (): void => {
  const { beats, sites, delay } = readSupports(AutoMovieMotionJump.jump(BOTH), "a");
  assert.deepEqual(beats, ["begin", "still", "low", "takeoff", "air", "land", "absorbed", "stood", "end"]);
  assert.deepEqual(beats.map(sites), [FEET, FEET, ["leftToePads", "rightToePads"], [], [], SOLES, SOLES, SOLES, SOLES]);
  // The flight is parted by the reader of the staging.
  const half = sum({ value: 0.36, factor: 0.5 });
  assert.deepEqual(beats.slice(1, -3).map(delay), [0.2, 0.3, 0.25, half, half]);
});

test("a jump off one foot gives it the weight before the other leaves, and that one lands with it", (): void => {
  const { beats, sites } = readSupports(AutoMovieMotionJump.jump(ONE), "a");
  assert.deepEqual(beats, ["begin", "still", "loads", "passes", "plants", "low", "takeoff", "air", "land", "absorbed", "stood", "end"]);
  const free = ["leftHeel", "leftToePads"];
  assert.deepEqual(beats.map(sites), [
    FEET, FEET, free, free, ["leftToePads", "rightHeel", "rightToePads"], ["rightToePads"], [], [], SOLES, SOLES, SOLES, SOLES,
  ]);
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
  assertNear(second("air") - second("takeoff"), second("land") - second("air"), "apex");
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

  test("a varied flight keeps both halves equal and both landing places fixed", () => {
    const { actOf, aside, secondOf, span } = checkVaried;
    checkVaried({
      seconds: 2.3, body: (who) => aside(who, placeStrider(who)),
      numbers: { flight: { ...span(BOTH.flight, "takeoff", "land"), per: "body" } },
      act: (who, { flight }) => [AutoMovieMotionJump.jump({ ...BOTH, id: actOf(who), body: who, flight })],
      holds: (played, who) => {
        const time = (name: string) => secondOf(played, who, name);
        const start = played.pose(who, 0);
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

  test("off one foot, the other leg goes up with it, and both feet land", (): void => {
    const played = playActs({ bodies: [GROUND, strider], statements: [AutoMovieMotionJump.jump(ONE)] }, jumpDetails);
    const [takeoff, air, land, stood] = ["takeoff", "air", "land", "stood"].map((name) => played.second(`hop/${name}`)) as [number, number, number, number];
    const height = (part: string | null, second: number): number => played.frame("a", part, second).position.y;
    assertNear(land - takeoff, 0.4, "duration off the ground");
    assertNear(height("rightToePads", takeoff), 0, "the right foot pushes off");
    assert.ok(height("leftSole", takeoff) > 0, "the other leg has already lifted");
    assert.ok(height("leftSole", air) > height("rightSole", air), "it is the higher one in the air");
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
    const place = (second: number, side?: "left") => played.frame("a", null, second, side).position;
    const left = played.frame("a", null, 0.6, "left");
    const right = played.frame("a", null, 0.6);
    assertNear(distanceOf(left.position, right.position), 0, "continuous cut", 0.005);
    assert.ok(place(1.1).y < place(0.6).y, "no launch after the cut");
    assert.deepEqual(played.frame("a", null, 0.6), right);
    assert.deepEqual(played.frame("a", null, 0.6, "left"), left);
  });
});
