import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieDeclaration, IAutoMovieRigLink, IAutoMovieStaging, IAutoMovieStagingBody, IAutoMovieStagingMeetingLaw, IAutoMovieStagingStatement, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, describe, test } from "vitest";

import { ORIGIN } from "../../internal/statement/ORIGIN";
import { UNSTATED } from "../../internal/statement/UNSTATED";
import { after } from "../../internal/statement/after";
import { at } from "../../internal/statement/at";
import { during } from "../../internal/statement/during";
import { held } from "../../internal/statement/held";
import { leaning } from "../../internal/statement/leaning";
import { onPart } from "../../internal/statement/onPart";
import { settled } from "../../internal/statement/settled";
import { shifted } from "../../internal/statement/shifted";
import { sum } from "../../internal/statement/sum";
import type { IPlayedActs } from "../../internal/test/staging/IPlayedActs";
import { STAGE_GRAVITY } from "../../internal/test/staging/STAGE_GRAVITY";
import { STAGE_START } from "../../internal/test/staging/STAGE_START";
import { assertEventOrder } from "../../internal/test/staging/assertEventOrder";
import { assertInRange } from "../../internal/test/staging/assertInRange";
import { assertNear } from "../../internal/test/staging/assertNear";
import { distanceOf } from "../../internal/test/staging/distanceOf";
import { drawActs } from "../../internal/test/staging/drawActs";
import { excavatorPose } from "../../internal/test/staging/excavatorPose";
import { handStrike } from "../../internal/test/staging/handStrike";
import { hindTarget, hoofStrike } from "../../internal/test/staging/hoofStrike";
import { initialFrames } from "../../internal/test/staging/initialFrames";
import { placeBox } from "../../internal/test/staging/placeBox";
import { placeExcavator } from "../../internal/test/staging/placeExcavator";
import { placeHorse } from "../../internal/test/staging/placeHorse";
import { placePerson } from "../../internal/test/staging/placePerson";
import { placeReacher } from "../../internal/test/staging/placeReacher";
import { placeStrider } from "../../internal/test/staging/placeStrider";
import { placeWalker } from "../../internal/test/staging/placeWalker";
import { playActs } from "../../internal/test/staging/playActs";
import { readMassHeight } from "../../internal/test/staging/readMassHeight";
import { reacherTip } from "../../internal/test/staging/reacherTip";
import { stageWork } from "../../internal/test/staging/stageWork";
import { supportMargin } from "../../internal/test/staging/supportMargin";
import { traceActFailure } from "../../internal/test/staging/traceActFailure";
import { traceBearings } from "../../internal/test/staging/traceBearings";
import { useStageCompiler } from "../../internal/test/staging/useStageCompiler";
import { worldAt } from "../../internal/test/staging/worldAt";
import type { IAutoMovieMotionWindupJoints } from "../act/IAutoMovieMotionWindupJoints";
import { AutoMovieMotionPassage } from "../passage/AutoMovieMotionPassage";
import { AutoMovieMotionStrike } from "./AutoMovieMotionStrike";

const { compiler: stageCompiler } = useStageCompiler();

const ground: IAutoMovieStagingBody = placeBox({ id: "ground", half: { x: 5, y: 0.5, z: 5 }, mass: null, at: { x: 0, y: -0.5, z: 0 } });
const pad: IAutoMovieStagingBody = placeBox({ id: "pad", half: { x: 0.05, y: 0.05, z: 0.05 }, mass: null, at: { x: 20, y: 1, z: 20 } });
const alone = { bearings: [], balanced: [], root: null, named: [], free: [] } as const;

/** Degrees by which the staging lets a turn be missed. */
const TURN: number = 0.5;

const LENGTH: number = 0.5;
const AT = { turn: 0, lift: 10, bend: -70 } as const;
const JOINTS = [
  { coordinate: { body: "arm", of: "lift" }, begins: 0.3, turn: 45, at: AT.lift, share: 0.7 },
  { coordinate: { body: "arm", of: "bend" }, begins: 0.2, turn: -130, at: AT.bend, share: 0.6 },
] as const;
const PLACE: IAutoMovieVector3 = reacherTip(LENGTH, AT);

/** Radius of the bars of the arm. */
const RADIUS: number = 0.02;

/**
 * Where the middle of what the arm strikes lies. A bar ends in half a ball, whose foremost point lies ahead of the
 * tip by the radius times 1 - cos 60 degrees when the bar comes down by 60 degrees. The nearest face is there.
 */
const HALF: number = 0.06;
const STRUCK: IAutoMovieVector3 = { ...PLACE, z: PLACE.z + RADIUS / 2 + HALF };
const ball: IAutoMovieStagingBody = placeBox({ id: "pad", half: { x: HALF, y: HALF, z: HALF }, mass: 1, at: STRUCK });

/** Something fixed that stands 0.1 m before the target, and the face that the arm meets. */
const FACE: number = PLACE.z - 0.1;
const guard: IAutoMovieStagingBody = placeBox({ id: "pad", half: { x: 0.3, y: 0.5, z: 0.02 }, mass: null, at: { ...PLACE, z: FACE + 0.02 } });

/** An arm that strikes at 0.9 seconds, where its joints bring the tip. */
function blow(props: {
  readonly struck: IAutoMovieStagingBody;
  readonly law: IAutoMovieStagingMeetingLaw;
  readonly beside?: readonly IAutoMovieStagingStatement[];
  readonly joints?: IAutoMovieMotionWindupJoints["joints"];

  /** Joints of the arm at the begin. Absent, those of its rest. */
  readonly starts?: Parameters<typeof placeReacher>[0]["values"];
} & Partial<Pick<AutoMovieMotionStrike.IStrike, "speed" | "until" | "free">>): Parameters<typeof playActs>[0] {
  const { struck, law, beside = [], joints = JOINTS, speed = null, free = [], until, starts } = props;
  return {
    seconds: 2.5, gravity: 0, bodies: [placeReacher({ id: "arm", length: LENGTH, at: ORIGIN, ...(starts === undefined ? {} : { values: starts }) }), struck],
    statements: [
      AutoMovieMotionStrike.strike({
        id: "blow", from: STAGE_START, end: onPart("arm", "tip"), target: worldAt(PLACE), speed, windup: { type: "joints", joints },
        between: { a: { bodies: ["arm"], only: [{ body: "arm", part: "far" }] }, b: { bodies: ["pad"] } }, law,
        preparation: 0.5, delivery: 0.4, finish: 0.4, ...alone, free, ...(until === undefined ? {} : { until }),
      }),
      ...beside,
    ],
  };
}

/** Metres per second of the struck thing, away from the arm. */
const leaving = (played: IPlayedActs, second: number): number =>
  (played.frame("pad", null, second + 0.005).position.z - played.frame("pad", null, second).position.z) / 0.005;

/**
 * The ball behind the blow, and behind one whose joints go the same way in less time. Their speeds grow by a tenth and
 * their accelerations by a fifth, which the limits of the arm allow.
 */
function compareBlows(): readonly [Required<IPlayedActs>, Required<IPlayedActs>] {
  const [lift, bend] = JOINTS;
  const play = (faster: number): Required<IPlayedActs> => playActs(blow({
    struck: ball, law: { type: "solid", rebound: 0.5 },
    joints: [{ ...lift, begins: lift.begins / faster }, { ...bend, begins: bend.begins / faster }],
  }), transfer);
  return [play(1), play(1.1)];
}

/** Compare rates on both sides of each impact with the observed travel. */
function transfer(played: Required<IPlayedActs>): string {
  const { motion, reader } = played;
  const arm = motion.bodies.find(({ id }) => id === "arm")!;
  const pad = motion.bodies.find(({ id }) => id === "pad")!;
  const impacts = motion.events.filter(({ kind }) => kind === "impact");
  const times = [...new Set([0.9, ...impacts.map(({ second }) => second)])];
  const rates = times.map((second) => {
    const at = (side: "left" | "right") => {
      const { bodies } = reader.read({ second, side, rates: true });
      const struck = bodies[motion.bodies.indexOf(pad)]!;
      const driver = bodies[motion.bodies.indexOf(arm)]!;
      assert.ok(struck.type === "present" && driver.type === "present");
      return { pad: struck.velocities?.slice(0, 6), joints: driver.rates };
    };
    return { second, left: at("left"), right: at("right"), travel: leaving(played, second) };
  });
  return JSON.stringify({ impacts, rates, limits: traceActFailure(played) });
}

/** A wish of the author about the struck thing. */
const wished = (id: string, second: number, aim: Partial<Extract<Extract<IAutoMovieStagingStatement, { type: "goal" }>["aim"], { type: "frame" }>>): IAutoMovieStagingStatement => ({
  type: "goal", id, when: { type: "moment", at: { type: "instant", id: "blow/contact", offset: second } },
  aim: {
    type: "frame", in: { type: "world" }, frame: onPart("pad"),
    hold: { x: { type: "open" }, y: { type: "open" }, z: { type: "open" }, turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } }, ...aim,
  },
});

/**
 * What is played of the blow beside a wish that it does not give.
 *
 * @param lacks Metres per second that the report has to tell as missing.
 * @param more Further statements beside the wish.
 */
function playWished(wish: IAutoMovieStagingStatement, lacks: number, more: readonly IAutoMovieStagingStatement[] = []): Required<IPlayedActs> {
  const { played, errors, warnings } = drawActs(blow({ struck: ball, law: { type: "solid", rebound: 0.5 }, beside: [wish, ...more] }));
  assertBlow({ errors, played });
  const contact = played.second("blow/contact");
  const actual = played.motion.events.filter(({ kind }) => kind === "impact");
  assert.deepEqual(actual.map(({ second }) => second), [contact]);
  const pad = played.motion.bodies.findIndex(({ id }) => id === "pad");
  const incoming = played.reader.read({ second: contact, side: "left", rates: true }).bodies[pad];
  const outgoing = played.reader.read({ second: contact, side: "right", rates: true }).bodies[pad];
  assert.ok(incoming?.type === "present" && incoming.velocities && outgoing?.type === "present" && outgoing.velocities);
  // The wish changes the launch. It cannot accelerate a resting pad
  // before the impact or replace its post-impact travel with a later jump.
  assertNear(incoming.velocities[2]!, 0, () => transfer(played));
  assertNear(outgoing.velocities[2]!, leaving(played, contact), () => transfer(played));
  assert.ok(outgoing.velocities[2]! > 0, "the pad leaves at the impact");
  const told: readonly number[] = warnings.flatMap(({ reason }) => {
    const speed: string | undefined = /let pad leave with a speed that is (\S+) m\/s away/.exec(reason)?.[1];
    return speed === undefined ? [] : [Number(speed)];
  });
  assert.ok(told.length > 0, `nothing is told of the blow: ${JSON.stringify(warnings.map(({ reason }) => reason))}`);
  for (const speed of told) assertNear(speed, lacks, "speed that is told as missing", 0.05);
  return played;
}

/** Show the requested arrival, actual impacts and worst reported gap on the same clock. */
function assertBlow({ errors, played }: Pick<ReturnType<typeof drawActs>, "errors" | "played">): void {
  const reasons = errors.map(({ kind, path, reason }) => `${kind} at ${path}: ${reason}`);
  if (errors.length > 0) {
    const impacts = played.motion.events.filter(({ kind }) => kind === "impact");
    const pairs = played.report.pairs.filter(({ a, b }) => a !== b && [a, b].includes("pad"));
    const seconds = new Set([0.9, ...impacts.map(({ second }) => second)]);
    for (const { answer } of pairs) if (answer.worst !== null) seconds.add(answer.worst);
    const states = Array.from(seconds, (second) => (["left", "right"] as const).map((side) => {
      const sample = played.reader.read({ second, side, rates: true });
      const arm = played.pose("arm", sample);
      const bodies = sample.bodies.map((body) => body.type === "present" ? {
        rates: body.rates?.slice(), root: body.velocities?.slice(0, 6),
      } : null);
      const tip = arm("tip").position;
      const elbow = arm("far").position;
      return { second, side, bodies, tip, elbow, pad: played.pose("pad", sample)(null) };
    }));
    reasons.push(transfer(played), JSON.stringify({ impacts, pairs, states }));
  }
  assert.deepEqual(reasons, []);
}

/** The farthest that the arm comes from a second on. Its bar ends in half a ball, whose foremost point is the tip only while the bar is level. */
function farthest(played: Required<IPlayedActs>, from: number): number {
  let most: number = -Infinity;
  for (let step = 0; from + step / 100 <= 2.5; step++) {
    const pose = played.pose("arm", from + step / 100);
    const tip = pose("tip").position.z;
    const elbow = pose("far").position.z;
    most = Math.max(most, tip + RADIUS * (1 - (tip - elbow) / LENGTH));
  }
  return most;
}

/** What an arm does second by second, with its impacts and what the report says is missed. */
function course(played: IPlayedActs): string {
  const seconds: readonly number[] = Array.from({ length: 26 }, (_, step) => step / 10);
  return JSON.stringify({
    tip: seconds.map((second) => Number(played.frame("arm", "tip", second).position.z.toFixed(4))),
    lift: seconds.map((second) => Number(played.value("arm", "lift", second).toFixed(1))),
    bend: seconds.map((second) => Number(played.value("arm", "bend", second).toFixed(1))),
    impacts: played.motion.events.filter(({ kind }) => kind === "impact").map(({ second, speed }) => [second, speed]),
    missed: played.report.statements.flatMap(({ statement, answers }) => answers.filter(({ outcome }) => outcome.type !== "met").map(({ part, outcome }) => [statement.path.join("/"), part, outcome])),
    rounds: played.report.rounds,
  });
}

/** Check the returned motion even when one of its other requests was missed. */
function inspectStrike({ played, errors, warnings }: ReturnType<typeof drawActs>) {
  const faults = [...errors, ...warnings.filter(({ kind }) => kind === "undecided")]
    .map(({ kind, path, reason }) => `${kind} at ${path}: ${reason}`);
  const check = (verify: () => void): void => {
    try {
      verify();
    } catch (error) {
      if (!(error instanceof assert.AssertionError)) throw error;
      faults.push(error.message);
    }
  };
  const met = (path: string): void => {
    const answer = played.report.statements.find(({ statement }) => statement.path.join("/") === path);
    check(() => assert.ok(answer && answer.answers.length > 0 && answer.answers.every(({ outcome }) => outcome.type === "met"),
      `${path}: ${JSON.stringify(answer)}`));
  };
  return { played, faults, check, met };
}

describe("One blow on bodies of every kind", (): void => {
  test.each([
    [1, 0, 1.25],
    [1.25, 0.025, 1.5],
  ] as const)("the windup uses the moving pad at its named contact at %s s", (beat, x, end) => {
    const target = onPart("pad", "middle");
    const strike = AutoMovieMotionStrike.strike({
      ...alone, id: "blow", from: STAGE_START, end: onPart("arm", "tip"), target, speed: null,
      windup: { type: "place", turn: { y: 0.05, z: -0.25 } },
      between: { a: { bodies: ["arm"] }, b: { bodies: ["pad"] } }, law: { type: "pass" },
      preparation: 0.5, delivery: at("signal"), finish: 0.25,
    });
    const way = strike.statements.at(-1);
    assert.ok(way?.type === "group");
    const [back, arrival] = way.statements;
    assert.ok(back?.type === "goal" && back.aim.type === "frame" && back.aim.in.type === "offset");
    assert.deepEqual(back.aim.in.from, { type: "held", frame: target, at: at("@Strike/contact") });
    assert.deepEqual(back.aim.in.shift, { y: 0.05, z: -0.25 });
    assert.ok(arrival?.type === "goal" && arrival.aim.type === "frame");
    assert.equal(arrival.aim.in, target);
    const { played, faults, check, met } = inspectStrike(drawActs({
      seconds: 1.75, gravity: 0,
      bodies: [
        placeReacher({ id: "arm", length: 0.5, at: ORIGIN }),
        placeBox({
          id: "pad", at: { x: -0.1, y: 0.7, z: 0.7 }, velocity: { ...ORIGIN, x: 0.1 },
          mass: 1, half: { x: 0.03, y: 0.03, z: 0.03 },
        }),
      ],
      statements: [after("signal", STAGE_START, beat), strike],
    }));
    const moments = ["blow/begin", "blow/turn", "blow/contact", "blow/end"];
    check(() => assertEventOrder(played, moments));
    check(() => assert.deepEqual(moments.map((name) => played.second(name)), [0, 0.5, beat, end]));
    check(() => assert.equal(played.second("signal"), beat));
    for (const side of ["left", "right"] as const) {
      const padAtTurn = played.frame("pad", "middle", 0.5, side).position;
      const padAtHit = played.frame("pad", "middle", beat, side).position;
      const turn = played.frame("arm", "tip", 0.5, side).position;
      const contact = played.frame("arm", "tip", beat, side).position;
      check(() => assertNear(distanceOf(padAtTurn, { x: -0.05, y: 0.7, z: 0.7 }), 0, `pad at turn on the ${side}`, 0.001));
      check(() => assertNear(distanceOf(padAtHit, { x, y: 0.7, z: 0.7 }), 0, `pad at contact on the ${side}`, 0.001));
      check(() => assertNear(distanceOf(turn, { x, y: 0.75, z: 0.45 }), 0, `turn on the ${side}`, 0.001));
      check(() => assertNear(distanceOf(contact, padAtHit), 0, `contact on the ${side}`, 0.001));
    }
    met("blow/way/back");
    met("blow/way/arrives");
    assert.deepEqual(faults, []);
  });

  test("the teeth of an excavator turn and arrive as the closed form says", (): void => {
    const [radius, height, pitch] = [8, 1, -60];
    const played = playActs({
      seconds: 6, bodies: [placeExcavator({ id: "machine", at: ORIGIN, start: [7, 1.5, pitch] }), pad],
      statements: [AutoMovieMotionStrike.strike({
        id: "digs", from: STAGE_START, end: onPart("machine", "teeth"), target: worldAt({ x: 0, y: height, z: radius }), speed: { along: { x: 0, y: 0, z: 1 }, value: 0.5, tolerance: 0.05 },
        windup: { type: "place", turn: { x: 0, y: 0, z: -0.5 } }, between: { a: { bodies: ["machine"] }, b: { bodies: ["pad"] } }, law: { type: "pass" },
        // On the way to the turn the boom takes 6.25 degrees at no more than 8 deg/s2, which an eased pace does in 2.39 s.
        preparation: 2.4, delivery: 2, finish: 1, ...alone,
        // The pitch of the bucket is the author's, at the turn and at the contact.
        free: ["turn", "contact"].map((id) => ({
          type: "goal" as const, id: `pitch-${id}`, when: { type: "moment" as const, at: { type: "instant" as const, id: `digs/${id}` } },
          aim: {
            type: "frame" as const, frame: onPart("machine", "teeth"), in: shifted({ type: "world" }, undefined, leaning({ pitch })),
            hold: { x: { type: "open" as const }, y: { type: "open" as const }, z: { type: "open" as const }, turnY: { type: "open" as const }, turnZ: { type: "open" as const }, turnX: { type: "held" as const, value: 0 } },
          },
        })),
      })],
    });
    // Three hinges have one pose for a place and a pitch, by the law of cosines.
    for (const [second, ahead] of [[2.4, radius - 0.5], [4.4, radius]] as const)
      for (const [joint, value] of Object.entries(excavatorPose(ahead, height, pitch))) assertNear(played.value("machine", joint, second), value, `${joint} at ${second}`, TURN);
    assertNear((played.frame("machine", "teeth", 4.4005).position.z - played.frame("machine", "teeth", 4.3995).position.z) / 0.001, 0.5, "speed", 0.05);
    assertInRange(played, "machine", 2.4, 5.4);
  });

  function standingPerson() {
    const { placed, rig } = placePerson.withRig({
      id: "person", person: "m-average", at: ORIGIN,
      // Without these starts, the arm would begin folded against the trunk.
      values: [{ of: "rightUpperArm", axis: "x", value: 0 }, { of: "rightLowerArm", axis: "flexion", value: 0 }],
    });
    const pose = initialFrames({ ...placed.body, rig });
    return { ...placed, front: pose("leftSole").position, rear: pose("rightSole").position };
  }
  let standing: ReturnType<typeof standingPerson> | undefined;
  afterAll(() => { standing = undefined; });

  test.each([0, 0.4])("a person strikes from a front foot that stands %d m further ahead", (ahead): void => {
    standing ??= standingPerson();
    const { body, declaration, height, front, rear } = standing;
    checkHand(body, height, front, rear, ahead, [declaration]);
  });

  test.each([0, 0.2, 0.4])("two bearing legs place the striking hand with the front foot %d m ahead", (ahead) => {
    const body = placeStrider("person");
    assert.ok(body.start);
    const front = { x: 0.09, y: 0, z: 0.03 };
    checkHand(body, body.start.place.position.y, front, { ...front, x: -front.x }, ahead, []);
  });

  function checkHand(
    body: IAutoMovieStagingBody, h: number, front: IAutoMovieVector3, rear: IAutoMovieVector3,
    ahead: number, declarations: readonly IAutoMovieDeclaration[],
  ): void {
    const foothold: IAutoMovieVector3 = { ...front, y: 0, z: front.z + ahead };
    const target: IAutoMovieVector3 = { x: -0.15 * h, y: 1.3 * h, z: 0.6 * h };
    const { played, faults, check, met } = inspectStrike(drawActs({
      seconds: 1.6, bodies: [ground, body, pad], declarations,
      statements: [handStrike(front, rear, ahead, shifted({ type: "world" }, {
        x: sum({ value: h, factor: -0.15 }), y: sum({ value: h, factor: 1.3 }), z: sum({ value: h, factor: 0.6 }),
      }))],
    }));
    // Read both sides of liftoff and landing and the entire swing at 400 Hz.
    const lift = 0.3;
    const plant = played.second("blow/turn");
    const frontStart = { ...front, y: 0 };
    const rearStart = { ...rear, y: 0 };
    const rearBearing = ahead === 0 ? "blow/bearing1" : "blow/bearing2";
    const inspect = (second: number, side: "left" | "right", phase: "before" | "swing" | "after") => {
      const sample = played.reader.read({ second, side });
      const pose = played.pose("person", sample);
      const airborne = ahead !== 0 && phase === "swing";
      const left = pose("leftSole");
      const right = pose("rightSole");
      const at = `${second} s on the ${side}`;
      if (!(distanceOf(right.position, rearStart) <= 0.001)) faults.push(`rear sole moved at ${at}`);
      if (airborne) {
        // A cubic with zero rates at both ends of each half of the step.
        const u = 1 - Math.abs(2 * (second - lift) / (plant - lift) - 1);
        const minimum = 0.025 * u * u * (3 - 2 * u);
        const { x, y } = left.position;
        if (!(y >= minimum - 0.001)) faults.push(`swing at ${at} needs ${minimum} m, got ${y} m`);
        if (!(Math.abs(x - front.x) <= 0.001)) faults.push(`lateral swing at ${at}`);
        const angle = AutoMovieGeometryQuaternion.angle(left.rotation, { x: 0, y: 0, z: 1, w: 0 });
        if (!(angle <= Math.PI / 360)) faults.push(`swing tilt at ${at} is ${angle} rad`);
      } else {
        const expected = phase === "after" ? foothold : frontStart;
        if (!(distanceOf(left.position, expected) <= 0.001)) faults.push(`front sole moved at ${at}`);
      }
      const active = Array.from(sample.relations, (n) => played.motion.relations[n]!.statement.path.join("/")).sort();
      const frontBearing = ahead !== 0 && phase === "after" ? "blow/bearing1" : "blow/bearing0";
      const expected = airborne ? [rearBearing] : [frontBearing, rearBearing];
      if (active.length !== expected.length || active.some((name, i) => name !== expected[i]))
        faults.push(`support at ${at}: ${active} instead of ${expected}`);
      for (const name of ["leftHeel", "leftSole", "leftToePads", "rightHeel", "rightSole", "rightToePads"]) {
        const { y } = (name === "leftSole" ? left : name === "rightSole" ? right : pose(name)).position;
        if (!(y >= -0.001)) faults.push(`${name} sinks to ${y} m at ${at}`);
      }
    };
    inspect(0, "right", "before");
    inspect(lift, "left", "before");
    for (let i = 0; i < 120; ++i) inspect(lift + (plant - lift) * i / 120, "right", "swing");
    inspect(plant, "left", "swing");
    inspect(plant, "right", "after");
    // The arm passes the trunk during delivery. Keep observing the newly planted feet through that passage.
    for (let i = 1; i < 160; ++i) inspect(plant + i / 400, "right", "after");
    for (const second of [0.8, 1, 1.2, 1.4, 1.6])
      for (const side of ["left", "right"] as const) inspect(second, side, "after");
    if (ahead !== 0) {
      const mid = played.frame("person", "leftSole", (lift + plant) / 2).position;
      const expected = { x: front.x, y: 0.025, z: front.z + ahead / 2 };
      if (!(distanceOf(mid, expected) <= 0.001)) faults.push(`mid-step: ${JSON.stringify({ mid, expected })}`);
    }
    if (declarations.length === 0) {
      // Sample the first eighth of delivery. At both ends of this short
      // interval the sole can look planted even though it sinks in between.
      const step = (played.second("blow/contact") - plant) / 32;
      const knees: number[] = [];
      for (let i = 0; i <= 4; ++i) {
        const second = plant + i * step;
        if (i !== 0) inspect(second, "right", "after");
        knees.push(played.value("person", "leftLowerLeg", second));
        if (i < 2) continue;
        // A bounded acceleration also bounds the difference of two
        // consecutive mean speeds, independently of the fitted curves.
        const change = knees[i]! - 2 * knees[i - 1]! + knees[i - 2]!;
        if (!(Math.abs(change) <= 10800 * step * step + 1e-10))
          faults.push(`left knee needs at least ${Math.abs(change) / (step * step)} deg/s² near ${second - step} s`);
      }
    }
    const moments = ["blow/begin", "blow/turn", "blow/contact", "blow/end"];
    check(() => assertEventOrder(played, moments));
    check(() => assert.deepEqual(moments.map((name) => played.second(name)), [0, 0.6, 1, 1.4]));
    for (const side of ["left", "right"] as const)
      check(() => assertNear(distanceOf(played.frame("person", "rightPalm", 1, side).position, target), 0, `target on the ${side}`, 0.001));
    check(() => assertInRange(played, "person", 0.6, 1.4));
    for (const pair of played.report.pairs)
      if (pair.a === "person" && pair.b === "person")
        check(() => assert.equal(pair.answer.outcome.type, "met", JSON.stringify(pair)));
    met("blow/bearing0");
    met("blow/bearing1");
    met("blow/way/arrives");
    if (ahead !== 0) {
      met("blow/bearing2");
      met("blow/way/swing");
      met("blow/way/clear");
    }
    if (faults.length) {
      const sites = ["leftSole", "rightSole", "rightPalm", "rightLowerArm"];
      if (declarations.length) sites.push("spine");
      faults.push(traceActFailure(played), traceBearings(played, "person", sites,
        ["leftLowerLeg", "leftFoot", "spine", "rightUpperArm", "rightLowerArm"]));
    }
    assert.deepEqual(faults, []);
  }

  test("a point is as fast as its time and its way let it be, and the rest is told", (): void => {
    const level = { x: 0, y: 0, z: 0, w: 1 };
    const link = (id: string): IAutoMovieRigLink => ({ id, mass: null, solids: [{ kind: "box", id: `${id}Hull`, material: "steel", halfExtents: { x: 0.02, y: 0.02, z: 0.02 }, transform: { position: ORIGIN, rotation: level } }] });
    const [start, target] = [0.9, 1];
    const slider: IAutoMovieStagingBody = {
      id: "slider", fixed: true,
      start: { in: { type: "world" }, place: { position: { x: 0, y: 1, z: 0 }, rotation: level }, values: [{ of: "way", value: start }] },
      rig: {
        type: "rig", id: "slider", materials: [{ id: "steel", friction: 0.5, restitution: 0, compliance: 0, damping: 0 }],
        links: [link("rail"), link("head")],
        joints: [{ id: "way", parent: "rail", child: "head", frame: { position: ORIGIN, rotation: level }, motion: { type: "axes", axes: [{ id: "along", motion: "slide", direction: { x: 0, y: 0, z: 1 }, range: { least: 0.1, most: 3 }, rest: 1 }] } }],
        sites: [{ id: "tip", material: "steel", surface: { type: "point" }, on: { type: "link", id: "head", frame: { position: ORIGIN, rotation: level } } }],
      },
    };
    const { played, errors, warnings } = drawActs({
      seconds: 1.5, gravity: 0, bodies: [slider, pad],
      statements: [AutoMovieMotionStrike.strike({
        id: "blow", from: STAGE_START, end: onPart("slider", "tip"), target: worldAt({ x: 0, y: 1, z: target }), speed: { along: { x: 0, y: 0, z: 1 }, value: 6.18, tolerance: 0.05 },
        windup: { type: "place", turn: { x: 0, y: 0, z: -0.3 } }, between: { a: { bodies: ["slider"] }, b: { bodies: ["pad"] } }, law: { type: "pass" },
        preparation: 0.5, delivery: 0.15, finish: 0.5, ...alone,
      })],
    });
    assertNear(played.value("slider", "way", 0.5), target - 0.3, "it turns where it was told");
    assertNear(played.value("slider", "way", 0.65), target, "it meets the place");
    const speed: number = (played.value("slider", "way", 0.6505) - played.value("slider", "way", 0.6495)) / 0.001;
    // A movement from rest that only goes forward stays below three times its mean speed.
    const mean: number = 0.3 / 0.15;
    assert.ok(speed > mean && speed < 3 * mean + 0.01, `${speed} m/s`);
    assert.deepEqual(errors, []);
    const name = "blow/way/speed";
    const report = played.report.statements.find(({ statement }) => statement.path.join("/") === name);
    assert.ok(report?.wish && report.answers.length === 1, JSON.stringify(report));
    const { interval, outcome: told } = report.answers[0]!;
    assert.deepEqual(interval, { start: 0.65, end: 0.65 });
    assert.equal(told.type, "nearest");
    assert.equal(told.remains.unit, "m/s");
    const misses = warnings.filter(({ reason }) => reason.includes(name));
    assert.deepEqual(misses.map(({ kind, severity, value }) => [kind, severity, value]), [["missed", "warning", told.remains.value]]);
    assertNear(Math.abs(told.remains.value), 6.18 - speed, "metres per second that are told", 0.05);
  });

  test("a horse kicks behind it while three hooves stand", (): void => {
    const { body, declaration, height } = placeHorse({ id: "horse", horse: "horse", at: ORIGIN });
    // The horse stands at the world origin. Its rest site is independent of the compiled kick.
    assert.ok(declaration.type === "part-model");
    const places = stageCompiler().model.product(declaration, { type: "affordances" });
    if (!places.success) assert.fail(JSON.stringify(places.errors));
    const hoof = places.value.find(({ id }) => id === "leftHind");
    assert.ok(hoof);
    checkHoof(body, height, hoof.frame.translation, [declaration]);
  });

  test("three planted feet hold the trunk as the fourth kicks backwards", () => checkWalker(false));

  test("three planted feet keep their heading through the same kick with articulated ankles", () => {
    checkWalker(true);
  });

  function checkWalker(ankles: boolean): void {
    const height = 0.52;
    const walker = placeWalker({ id: "horse", legs: 4, height, speed: 0, ...(ankles && { sole: { x: 0.04, z: 0.09 } }) });
    assert.ok(walker.rig.type === "rig");
    const names = ["leftFore", "rightFore", "leftHind", "rightHind"];
    // Keep point contacts on both walkers. Adding ankle motion must not enlarge the support area.
    const sites = walker.rig.sites!.map((site) => site.id.startsWith("foot")
      ? { ...site, id: names[Number(site.id.slice(4))]!, surface: { type: "point" as const } } : site);
    // In stance each two-bar leg ends directly below its hip.
    checkHoof({ ...walker, rig: { ...walker.rig, sites } }, height, { x: 0.1, y: 0, z: -0.25 }, []);
  }

  function checkHoof(
    body: IAutoMovieStagingBody, height: number, hoof: IAutoMovieVector3,
    declarations: readonly IAutoMovieDeclaration[],
  ): void {
    const target: IAutoMovieVector3 = { x: hoof.x, y: hoof.y + 0.35 * height, z: hoof.z - 0.5 * height };
    const stands = ["leftFore", "rightFore", "rightHind"] as const;
    // The middle of four hooves lies on the line between two of them. So the trunk first goes over
    // the three that stay, ahead and away from the one that kicks, as that of a horse does.
    const shifts = 0.5;
    const kept = { type: "kept", at: STAGE_START } as const;
    const root = {
      frame: onPart("horse"), in: held(onPart("horse"), STAGE_START), facing: 0, leans: 0, tips: 0,
      place: { x: sum({ value: height, factor: -0.04 }), y: 0, z: sum({ value: height, factor: 0.08 }) }, spread: { distance: 0.01, angle: 1 },
    };
    let staging!: IAutoMovieStaging;
    const { played, faults: reasons, check, met } = inspectStrike(drawActs({
      seconds: 1.4 + shifts, bodies: [ground, body, pad], declarations, report: ["corrections"],
      onStaging: (source) => { staging = source; },
      statements: [
        AutoMovieMotionPassage.course({
          id: "shifts", from: STAGE_START, balanced: [{ bodies: ["horse"], from: "begin", to: "over" }],
          contacts: [...stands, "leftHind"].map((end) => ({
            a: onPart("ground", "top"), b: onPart("horse", end), hold: { x: kept, y: kept, z: kept, turnX: kept, turnY: kept, turnZ: kept },
            from: "begin", to: "over", sets: null,
          })),
          beats: [{ ...UNSTATED, name: "over", arrives: shifts, sets: "begin", turns: null, root }],
        }),
        // It stays there as the leg is drawn up. A leg that is thrown moves the trunk against it.
        hoofStrike(hindTarget(height), {
          from: { type: "instant", id: "shifts/end" },
          free: [settled("trunk", during({ type: "instant", id: "kick/begin" }, { type: "instant", id: "kick/turn" }), root)],
        }),
      ],
    }));
    // A failed support check still returns the nearest play. Check its strike and
    // planted sites before requesting any optional load diagnostics.
    met("kick/way/back");
    met("kick/way/arrives");
    met("kick/way/speed");
    const contact = 0.8 + shifts;
    const start = played.pose("horse", 0);
    check(() => assertNear(distanceOf(start("leftHind").position, hoof), 0, "initial hind contact", 0.001));
    const atKick = played.pose("horse", shifts);
    const hit = played.pose("horse", contact);
    const checkBearing = (pose: typeof start, foot: string, second: number, side: "left" | "right", reference: typeof start) => {
      const name = `${foot} at ${second} s on the ${side}`;
      const frame = pose(foot);
      check(() => assertNear(distanceOf(frame.position, start(foot).position), 0, name, 0.001));
      // The ground is fixed. Each kept relation also holds the entire foot attitude at its own start.
      const angle = AutoMovieGeometryQuaternion.angle(frame.rotation, reference(foot).rotation);
      check(() => assertNear(angle, 0, name + " rotation", TURN * Math.PI / 180));
    };
    check(() => assertEventOrder(played, ["kick/begin", "kick/turn", "kick/contact", "kick/end"]));
    check(() => assert.equal(played.second("shifts/end"), shifts));
    check(() => assert.equal(played.second("kick/begin"), shifts));
    check(() => assert.equal(played.second("kick/turn"), 1.1));
    // The clock sums the shift, preparation and delivery. One binary64 step at 1.3 s is 2^-52 s.
    check(() => assertNear(played.second("kick/contact"), 1.3, "contact time", Number.EPSILON));
    const end = played.second("kick/end");
    check(() => assertNear(end, 1.7, "kick end", Number.EPSILON));
    const turn = played.frame("horse", "leftHind", 1.1).position;
    check(() => assertNear(distanceOf(turn, { ...target, z: target.z + 0.4 }), 0, "hoof windup", 0.001));
    check(() => assertNear(distanceOf(hit("leftHind").position, target), 0, "target", 0.001));
    for (const end of stands)
      check(() => assertNear(distanceOf(hit(end).position, start(end).position), 0, `${end} stands`));
    check(() => assertNear((played.frame("horse", "leftHind", contact - 0.0005).position.z - played.frame("horse", "leftHind", contact + 0.0005).position.z) / 0.001, 4, "speed", 0.3));

    // Observe each phase and both sides of the release at the end of the kick.
    const planted = ["kick/bearing0", "kick/bearing1", "kick/bearing2"];
    const before = ["shifts/way/touch0", "shifts/way/touch1", "shifts/way/touch2", "shifts/way/touch3"];
    for (const path of [...before, ...planted]) met(path);
    const shifting = played.reader.read({ second: shifts / 2, side: "right" });
    check(() => assert.deepEqual(Array.from(shifting.relations, (i) => played.motion.relations[i]!.statement.path.join("/")).sort(), before));
    const halfway = played.pose("horse", shifting);
    for (const foot of [...stands, "leftHind"]) checkBearing(halfway, foot, shifts / 2, "right", start);
    // Include the interior turnZ maximum reported for all three bearings on the original walker.
    for (const second of [0.8, 1.1, 1.1870619833263318, 1.2, contact, 1.5, end]) {
      for (const side of ["left", "right"] as const) {
        const sample = played.reader.read({ second, side });
        const active = Array.from(sample.relations, (i) => played.motion.relations[i]!.statement.path.join("/")).sort();
        const released = second === end && side === "right";
        check(() => assert.deepEqual(active, released ? [] : planted, `hoof support at ${second} s on the ${side}`));
        const pose = played.pose("horse", sample);
        for (const foot of stands) checkBearing(pose, foot, second, side, atKick);
        if (second === 1.2) {
          const { z } = pose("leftHind").position;
          check(() => assert.ok(z > target.z && z < turn.z, `backward stroke at ${second} s reached ${z} m`));
        }
      }
    }

    const index = played.motion.bodies.findIndex(({ id }) => id === "horse");
    const weigh = readMassHeight(played.motion.bodies[index]!.rig);
    const read = (second: number, side: "left" | "right") => {
      const sample = played.reader.read({ second, side, rates: true });
      const state = sample.bodies[index];
      assert(state?.type === "present");
      const mass = weigh(state);
      assert(mass);
      const released = second === shifts && side === "right";
      const paths = Array.from(sample.relations, (i) => played.motion.relations[i]!.statement.path.join("/"));
      check(() => assert.deepEqual(paths.sort(), released ? planted : before));
      const pose = played.pose("horse", sample);
      for (const end of released ? stands : [...stands, "leftHind"])
        checkBearing(pose, end, second, side, released ? atKick : start);
      return {
        second, side, y: mass.y, vy: mass.vy, active: sample.relations,
        root: { y: state.frames[1], vy: state.velocities?.[1] },
      };
    };
    const transfer = [CLOSING_START, (CLOSING_START + shifts) / 2, shifts].flatMap((second) =>
      [read(second, "left"), read(second, "right")]);
    const early = transfer[1]!, mid = transfer[3]!, late = transfer[4]!;
    for (const span of [supportMargin(early, late, STAGE_GRAVITY), supportMargin(early, mid, STAGE_GRAVITY), supportMargin(mid, late, STAGE_GRAVITY)])
      check(() => assert(span.height >= 0 && span.braking >= 0 && span.speed >= 0, JSON.stringify(span)));
    // A path can change owners at release. A force on a relation which
    // no longer bears the horse would invalidate the support comparison.
    if (reasons.length) stageWork.current()?.mark("hoof transfer", { transfer, reasons });
    const loads = stageCompiler().staging.prepareLoads({ staging });
    const forces = (second: number, side: "left" | "right") => {
      if (!loads.value) return { refused: loads.success ? [] : loads.errors.map(({ reason }) => reason) };
      return loads.value.read({ second, side }).map((load, i) => ({
        path: played.motion.relations[i]!.statement.path, load,
      }));
    };
    check(() => assert(loads.value, "missing support reader"));
    const reactions = transfer.map(({ second, side, active }) => {
      const rows = forces(second, side);
      if (Array.isArray(rows)) {
        check(() => assert.equal(rows.length, played.motion.relations.length));
        for (const [i, { path, load }] of rows.entries()) {
          if (!active.includes(i)) check(() => assert.equal(load, null, path.join("/") + " inactive"));
          else check(() => assert.notEqual(load, null, path.join("/") + " active"));
          if (load?.type === "unknown") reasons.push(path.join("/") + " " + side + " at " + second + ": " + load.missing);
          if (load?.type === "loaded")
            check(() => assert(Number.isFinite(load.force.y) && load.force.y >= 0,
              JSON.stringify({ second, side, path, normal: load.force.y })));
        }
      }
      return { second, side, rows };
    });
    if (reasons.length) {
      stageWork.current()?.mark("hoof loads", { reactions, reasons });
      reasons.push(JSON.stringify({ transfer, reactions }), traceActFailure(played),
        traceBearings(played, "horse", [...stands, "leftHind"], ["hindquarters", "rightHindCannon"],
          (second, side) => reactions.find((r) => r.second === second && r.side === side)?.rows ?? forces(second, side)));
    }
    assert.deepEqual(reasons, []);
  }
});

// First affected time in the original four-contact play (8de294a3d1c, #8517).
const CLOSING_START = 0.49893674073275546;

describe("What the touch of a blow does", (): void => {
  // Both speed and place compare against the same two unaltered blows.
  let comparison: ReturnType<typeof compareBlows> | undefined;
  const sent = () => {
    comparison ??= compareBlows();
    return comparison;
  };
  afterAll(() => { comparison = undefined; });

  test("the law changes nothing before the touch, and what is passed through stays", (): void => {
    const [pass, solid, stick] = ([{ type: "pass" }, { type: "solid", rebound: 1 }, { type: "stick" }] as const).map((law) => playActs(blow({ struck: ball, law })));
    assert.ok(pass && solid && stick);
    for (const played of [solid, stick])
      for (const second of [0.2, 0.5, 0.7, 0.85])
        for (const [body, part] of [["arm", "tip"], ["pad", null]] as const)
          assertNear(distanceOf(played.frame(body, part, second).position, pass.frame(body, part, second).position), 0, `${body} at ${second}`);
    assertNear(distanceOf(pass.frame("pad", null, 2).position, pass.frame("pad", null, 0).position), 0, "it stays");
    assertNear(distanceOf(pass.frame("arm", "tip", 0.9).position, PLACE), 0, "the tip goes on");
    // What sticks goes with the tip from then on.
    const held = (second: number): number => distanceOf(stick.frame("arm", "tip", second).position, stick.frame("pad", null, second).position);
    for (const second of [1.2, 2, 2.5]) assertNear(held(second), held(1), `it sticks at ${second}`);
  });

  test("the push grows with one and the share of the speed that returns", (): void => {
    const [none, some, whole] = [0, 0.3, 1].map((rebound) => leaving(playActs(blow({ struck: ball, law: { type: "solid", rebound } })), 0.905));
    assert.ok(none! > 0, `it leaves at ${none}`);
    assertNear(whole! / none!, 2, "a whole rebound against none", 0.05);
    assertNear(some! / none!, 1.3, "a rebound of 0.3 against none", 0.05);
  });

  // Both wishes ask for what the same ball gets from a faster arm. This arm does not give it, which is told.
  test("a wish on what is struck gives it another speed than the blow does", (): void => {
    const [free, faster] = sent();
    const [from, to] = [0.91, 1.91].map((second) => faster.frame("pad", null, second).position) as [IAutoMovieVector3, IAutoMovieVector3];
    // Nothing acts on it behind the touch, so its way in one second is its speed.
    const quick = wished("quick", 0, { velocity: { linear: { x: to.x - from.x, y: to.y - from.y, z: to.z - from.z } }, speedTolerance: 0.05 });
    const wanted: number = leaving(faster, 0.91);
    const lacks: number = wanted - leaving(free, 0.91);
    assert.ok(lacks > 0.05, `${wanted} m/s is what the blow gives without the wish. ${lacks > 0.05 ? "" : [free, faster].map(transfer).join("\n")}`);
    const played = playWished(quick, lacks);
    assertNear(leaving(played, 0.91), wanted, "speed", 0.05);
    assert.equal(played.motion.events.filter(({ kind }) => kind === "impact").length, 1);
  });

  test("two speeds of one touch are told, each by its name", (): void => {
    const input = blow({
      struck: ball, law: { type: "solid", rebound: 0.5 },
      beside: [wished("quick", 0, { velocity: { linear: { x: 0, y: 0, z: 1 } }, speedTolerance: 0.05 })],
      speed: { along: { x: 0, y: 0, z: 1 }, value: 6, tolerance: 0.05 },
    });
    const { errors, warnings, played } = drawActs(input);
    // Both are wishes, so what they cannot have together is no error.
    assertBlow({ errors, played });
    const group = input.statements[0]!;
    assert.ok(group.type === "group");
    const index = group.statements.findIndex(({ id }) => id === "way");
    const way = group.statements[index]!;
    assert.ok(way.type === "group");
    const speed = way.statements.findIndex(({ id }) => id === "speed");
    assert.ok(speed >= 0);
    // The staging starts with the start and close instants.
    const at = (path: readonly (string | number)[]) => warnings.filter(({ segments }) =>
      segments.length === path.length && segments.every((part, i) => part === path[i]));
    const departure = at(["statements", 3]);
    const arrival = at(["statements", 2, "statements", index, "statements", speed]);
    for (const entries of [departure, arrival]) {
      assert.deepEqual(entries.map(({ kind, severity }) => [kind, severity]), [["missed", "warning"]], JSON.stringify(warnings));
      const { value } = entries[0]!;
      assert.ok(typeof value === "number" && Math.abs(value) > 0.05);
    }
    assert.match(departure[0]!.expected, / for quick$/);
    assert.match(departure[0]!.reason, /let pad leave with a speed/);
    assert.match(arrival[0]!.reason, /blow\/way\/speed/);
    const reports = played.report.statements.filter(({ statement: { path } }) =>
      path.join("/") === "blow/way/speed" || path.join("/") === "quick");
    assert.deepEqual(reports.map(({ statement }) => statement.path), [["blow", "way", "speed"], ["quick"]]);
    assert.ok(reports[0]!.answers.some(({ outcome }) =>
      (outcome.type === "nearest" || outcome.type === "impossible") && outcome.remains.value === arrival[0]!.value));
    assertNear(leaving(played, 0.91), 1, "the stated pad speed", 0.05);
  });

  // Two bodies that count as meeting only shortly before the wish are far apart by then.
  const late: IAutoMovieStagingStatement = {
    type: "meeting", id: "after", a: { bodies: ["arm"], only: [{ body: "arm", part: "far" }] }, b: { bodies: ["pad"] }, law: { type: "pass" },
    during: during({ type: "instant", id: "blow/contact", offset: 0.95 }, null),
  };
  test.each([
    ["alone", []], ["beside a later meeting", [late]],
  ] as const)("a wish on where it comes to after the touch is met without a second one, %s", (_, more): void => {
    const [free, faster] = sent();
    const aim: IAutoMovieVector3 = faster.frame("pad", null, 1.9).position;
    try {
      assert.throws(() => assertNear(distanceOf(free.frame("pad", null, 1.9).position, aim), 0, "place"), "the blow brings it there without the wish");
    } catch (error) {
      throw new Error([String(error), transfer(free), transfer(faster)].join("\n"), { cause: error });
    }
    const there = wished("there", 1, { in: worldAt(aim), hold: { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } } });
    const played = playWished(there, leaving(faster, 0.91) - leaving(free, 0.91), more);
    assertNear(distanceOf(played.frame("pad", null, 1.9).position, aim), 0, "place");
    assert.equal(played.motion.events.filter(({ kind }) => kind === "impact").length, 1);
  });

  test("something that comes in between stops the blow on its own way", (): void => {
    const [stopped, free] = [guard, pad].map((struck) => playActs(blow({ struck, law: { type: "solid", rebound: 0 }, starts: { lift: 45, bend: -130 } }), transfer));
    assert.ok(stopped && free);
    const end = farthest(stopped, 0);
    try {
      assertNear(end, FACE, "it ends at the guard");
    } catch (error) {
      throw new Error(`Stopped: ${course(stopped)}, free: ${course(free)}`, { cause: error });
    }
    // No other way is sought: until the touch it is the way of the free blow.
    for (const second of [0.2, 0.5, 0.65]) assertNear(distanceOf(stopped.frame("arm", "tip", second).position, free.frame("arm", "tip", second).position), 0, `way at ${second}`);
    assertNear(distanceOf(free.frame("arm", "tip", 0.9).position, PLACE), 0, "the free blow");
  });

  test("an arm that begins across the guard is drawn back out of it and stops at its face", (): void => {
    const { played } = drawActs(blow({ struck: guard, law: { type: "solid", rebound: 0 } }));
    assert.ok(played.frame("arm", "tip", 0).position.z > FACE, "it begins across");
    assert.ok(played.frame("arm", "tip", 0.5).position.z < FACE, "it is out at the turn");
    assertNear(farthest(played, 0.5), FACE, "it ends at the guard");
  });
});

describe("The wind-up and the end of a blow", (): void => {
  test("a wind-up is seen from any pose before it", (): void => {
    const played = playActs(blow({ struck: pad, law: { type: "pass" }, starts: { turn: 0, lift: 30, bend: -115 } }));
    for (const { coordinate: { of }, begins, turn } of JOINTS)
      assertNear(played.value("arm", of, 0.9 - begins), turn, `${of} at its turn`, TURN);
    // Read all joints at one instant before moving the reader to the next.
    const previous = JOINTS.map(({ coordinate: { of } }) => played.value("arm", of, 0));
    for (let step = 1; step <= 1300; ++step) {
      for (const [i, { coordinate: { of } }] of JOINTS.entries()) {
        const current = played.value("arm", of, step / 1000);
        const way = Math.abs(current - previous[i]!);
        assert.ok(way < 1, `${of} jumps by ${way} degrees at ${(step - 1) / 1000}`);
        previous[i] = current;
      }
    }
    assertInRange(played, "arm", 0.6, 1.3);
  });

  test("a base that begins at its turn is drawn with its jump, and the jump is told", (): void => {
    const [lift, bend] = JOINTS;
    // It begins with the act, so no time is left to come from 40 degrees to its turn.
    const { played, errors } = drawActs(blow({ struck: pad, law: { type: "pass" }, joints: [{ ...lift, begins: 0.9 }, bend] }));
    assertNear(played.value("arm", "lift", 0), lift.turn, "the joint is at its turn at once", TURN);
    assertNear(played.value("arm", "lift", 0.9), lift.at, "the joint at the contact", TURN);
    const jump = errors.find(({ kind, reason }) => kind === "conflict" && reason.includes("lift"));
    assert.ok(jump !== undefined, JSON.stringify(errors));
    for (const value of ["40", "45", "0 s"]) assert.ok(`${jump.reason} ${jump.expected}`.includes(value), `${value} is not named: ${jump.reason}`);
  });

  test("a wish for speed takes no joint out of its spread", (): void => {
    const played = playActs(blow({
      struck: pad, law: { type: "pass" }, speed: { along: { x: 0, y: 0, z: 1 }, value: 3, tolerance: 0.1 },
      free: [{
        type: "goal", id: "bends", when: { type: "moment", at: { type: "instant", id: "blow/contact" } },
        aim: { type: "measure", measure: { type: "coordinate", coordinate: { body: "arm", of: "bend" } }, within: { least: AT.bend - 3, most: AT.bend + 3 }, tolerance: TURN },
      }],
    }));
    assertNear(played.value("arm", "bend", 0.9), AT.bend, "the bend at the contact", 3 + TURN);
  });

  test("a blow that is called off is the same until then and no longer", (): void => {
    const law = { type: "pass" } as const;
    const whole = playActs(blow({ struck: pad, law }));
    // Half of the delivery.
    const cut = playActs(blow({ struck: pad, law, until: { type: "instant", id: "start", offset: 0.7 } }));
    for (const second of [0.1, 0.4, 0.6, 0.699]) assert.deepEqual(cut.frame("arm", "tip", second), whole.frame("arm", "tip", second), `at ${second}`);
    assertNear(distanceOf(whole.frame("arm", "tip", 0.9).position, PLACE), 0, "the whole blow");
    assert.ok(distanceOf(cut.frame("arm", "tip", 0.9).position, PLACE) > 0.05);
  });
});
