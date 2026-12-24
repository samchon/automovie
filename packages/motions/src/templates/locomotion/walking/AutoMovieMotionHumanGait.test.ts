import type { IAutoMovieMotionHumanPlay, IAutoMoviePerformanceReader } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { here } from "../../../internal/test/here";
import { humanPerformer, motionSession } from "../../../internal/test/motions/humanPerformance";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanGait } from "./AutoMovieMotionHumanGait";

const location = here();

/** Straight ahead, so every footfall's x is its distance from the route. */
const AHEAD = { x: 0, y: 0, z: 6 } as const;

test("the same route determines the walking base and the duration of the track", (): void => {
  const to = { x: 0, y: 0, z: 2 };
  const via = [{ x: 1, y: 0, z: 1 }];
  const [action] = AutoMovieMotionHumanChain.subject("a").play({
    id: "arrive",
    location,
    ...AutoMovieMotionHumanGait.walk({ to, via, face: 90 }),
  }).actions;
  assert.ok(action?.program.type === "program");
  const result = motionSession().motion.author.program(action.program);
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  const [actor] = action.bindings;
  assert.ok(actor?.type === "human");
  const route = actor.binding?.operands?.route;
  assert.ok(route?.type === "travel");
  assert.deepEqual(actor.binding?.timing?.phases[0]?.length, {
    type: "operation", operation: { type: "input", name: "route" },
  });
  assert.deepEqual(route.props.arrivalFacing, { type: "yaw", yaw: 90 });
  assert.deepEqual(route.props.target, {
    type: "world", transform: { position: to, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  });
  assert.deepEqual(route.props.via, [{
    type: "world", transform: { position: via[0], rotation: { x: 0, y: 0, z: 0, w: 1 } },
  }]);
});

test("a limping walker stands for less time on the injured foot, whichever it is", () => {
  for (const injured of ["left", "right"] as const) {
    const falls = footfalls(AutoMovieMotionHumanGait.limp({
      ...AutoMovieMotionHumanGait.INJURIES.ankle, to: AHEAD, injured, unevenness: 0,
    }));
    // A foot bears alone until the other one lands.
    const borne = { injured: [] as number[], sound: [] as number[] };
    for (const [i, fall] of falls.slice(1, -2).entries())
      borne[fall.foot === `${injured}Foot` ? "injured" : "sound"].push(falls[i + 2]!.filmSecond - fall.filmSecond);
    assert.ok(borne.injured.length > 0 && borne.sound.length > 0);
    assert.ok(Math.max(...borne.injured) < Math.min(...borne.sound), `${injured}: ${JSON.stringify(borne)}`);
  }
});

test("the trunk of a walker with a hurt hip leans over the injured leg while it bears, whichever it is", () => {
  const { lurchDegrees } = AutoMovieMotionHumanGait.INJURIES.hip;
  for (const injured of ["left", "right"] as const) {
    const reader = steps(AutoMovieMotionHumanGait.limp({
      ...AutoMovieMotionHumanGait.INJURIES.hip, to: AHEAD, injured, unevenness: 0,
    }), ["sternum", "lowerBack"]);
    const leans = { injured: [] as number[], sound: [] as number[] };
    for (const [i, fall] of reader.footfalls.slice(1, -2).entries()) {
      // The other foot leaves the floor after this one lands, so the middle of its stance is past the middle of the step.
      const next = reader.footfalls[i + 2]!.filmSecond;
      const sample = reader.read({ filmSecond: fall.filmSecond + (next - fall.filmSecond) * 0.6 });
      if (!sample.success) assert.fail(JSON.stringify(sample.errors));
      const [chest, back] = sample.value.performers[0]!.frames.map(({ world }) => world.translation);
      const aside = (chest!.x - back!.x) * (injured === "left" ? 1 : -1);
      leans[fall.foot === `${injured}Foot` ? "injured" : "sound"].push(Math.atan2(aside, chest!.y - back!.y) * 180 / Math.PI);
    }
    assert.ok(leans.injured.length > 0 && leans.sound.length > 0);
    assert.ok(Math.min(...leans.injured) > Math.max(...leans.sound) + lurchDegrees / 2, `${injured}: ${JSON.stringify(leans)}`);
  }
});

test("every step of a called march takes the same time", () => {
  const seconds = footfalls(AutoMovieMotionHumanGait.formalParadeMarch({ ...AutoMovieMotionHumanGait.PARADE, to: AHEAD }))
    .map(({ filmSecond }) => filmSecond);
  // The first step starts and the last one stops the walk.
  const periods = seconds.slice(1, -1).map((second, i) => second - seconds[i]!).slice(1);
  assert.ok(periods.length > 2);
  assert.ok(Math.max(...periods) - Math.min(...periods) < 1e-6, JSON.stringify(periods));
});

test("an intoxicated walker wanders off the route a strolling one keeps to", () => {
  const wander = (play: IAutoMovieMotionHumanPlay): number =>
    Math.max(...footfalls(play).map(({ point }) => Math.abs(point.x)));
  const strolling = wander(AutoMovieMotionHumanGait.stroll({ ...AutoMovieMotionHumanGait.STROLL, to: AHEAD }));
  const staggering = wander(AutoMovieMotionHumanGait.intoxicatedStagger({ ...AutoMovieMotionHumanGait.DRUNK, to: AHEAD }));
  assert.ok(staggering > strolling + 0.05, `${staggering} against ${strolling}`);
});

test("the steps of a panicked, an exhausted and an intoxicated walker differ more than those of a strolling one", () => {
  const spread = (play: IAutoMovieMotionHumanPlay): number => {
    const falls = footfalls(play).slice(1, -1);
    const lengths = falls.slice(1).map(({ point }, i) => point.z - falls[i]!.point.z);
    return Math.max(...lengths) - Math.min(...lengths);
  };
  const strolling = spread(AutoMovieMotionHumanGait.stroll({ ...AutoMovieMotionHumanGait.STROLL, to: AHEAD }));
  for (const [name, play] of [
    ["panicked", AutoMovieMotionHumanGait.panickedRun({ ...AutoMovieMotionHumanGait.PANIC, to: { ...AHEAD, z: 12 } })],
    ["exhausted", AutoMovieMotionHumanGait.exhaustedStumble({ ...AutoMovieMotionHumanGait.EXHAUSTED, to: AHEAD })],
    ["intoxicated", AutoMovieMotionHumanGait.intoxicatedStagger({ ...AutoMovieMotionHumanGait.DRUNK, to: AHEAD })],
  ] as const)
    assert.ok(spread(play) > strolling, name);
});

test("a skip lands twice on each foot in turn", () => {
  const feet = footfalls(AutoMovieMotionHumanGait.joyfulSkip({
    ...AutoMovieMotionHumanGait.JOYFUL.skip, path: [AHEAD], seconds: 4,
  })).map(({ foot }) => foot);
  // The first and the last landing may stand alone.
  const inner = feet.join(" ").match(/leftFoot leftFoot rightFoot rightFoot|rightFoot rightFoot leftFoot leftFoot/);
  assert.ok(inner !== null, feet.join(" "));
});

test("the next action takes over from a carriage in the seconds its author gives the way out", () => {
  const { law } = AutoMovieMotionHumanGait.stroll({
    to: AHEAD, stride: 1, armSwing: 1, carriage: { settle: 0.4, release: 0.7, angles: { chest: [5, 0, 0] } },
  });
  assert.ok(law.type === "human");
  const rows = Object.values(law.policy.interrupts ?? {}).flat();
  assert.ok(rows.length > 0);
  for (const row of rows) assert.equal(row?.blend, 0.7);
});

test("any action may take over from a walk and from a run at any instant", () => {
  for (const play of [AutoMovieMotionHumanGait.walk({ to: AHEAD }), AutoMovieMotionHumanGait.sprint({ to: AHEAD })])
    assert.deepEqual(play.law.policy?.interrupts, {
      any: [{ window: { start: 0, end: 1 }, kind: "inertialize", entry: 0 }],
    });
});

/** The landings of one performer who starts at the origin facing +Z. */
function footfalls(play: IAutoMovieMotionHumanPlay): readonly IAutoMoviePerformanceReader.IFootfall[] {
  return steps(play).footfalls;
}

/** The film of that performer, who shows these places of the body. */
function steps(play: IAutoMovieMotionHumanPlay, sites: readonly string[] = []): IAutoMoviePerformanceReader {
  const prepared = motionSession().motion.author.prepare({
    type: "performance", id: "gait-steps", location, performers: [humanPerformer(location, "a", [play])],
  }, { frames: sites.map((site) => ({ type: "site", performer: "a", path: [site] })) });
  if (!prepared.success) assert.fail(JSON.stringify(prepared.errors));
  return prepared.value;
}
