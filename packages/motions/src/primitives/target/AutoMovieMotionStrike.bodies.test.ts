import type { IAutoMovieDeclaration, IAutoMovieRigLink, IAutoMovieStaging, IAutoMovieStagingBody, IAutoMovieStagingMeetingLaw, IAutoMovieStagingStatement, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, describe, test } from "vitest";

import { ORIGIN } from "../../internal/statement/ORIGIN";
import { UNSTATED } from "../../internal/statement/UNSTATED";
import { during } from "../../internal/statement/during";
import { held } from "../../internal/statement/held";
import { leaning } from "../../internal/statement/leaning";
import { onPart } from "../../internal/statement/onPart";
import { settled } from "../../internal/statement/settled";
import { shifted } from "../../internal/statement/shifted";
import type { IPlayedActs } from "../../internal/test/staging/IPlayedActs";
import { STAGE_GRAVITY } from "../../internal/test/staging/STAGE_GRAVITY";
import { STAGE_START } from "../../internal/test/staging/STAGE_START";
import { assertInRange } from "../../internal/test/staging/assertInRange";
import { assertNear } from "../../internal/test/staging/assertNear";
import { distanceOf } from "../../internal/test/staging/distanceOf";
import { drawActs } from "../../internal/test/staging/drawActs";
import { excavatorPose } from "../../internal/test/staging/excavatorPose";
import { handStrike } from "../../internal/test/staging/handStrike";
import { hoofStrike } from "../../internal/test/staging/hoofStrike";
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

/** The event is computed from the incoming curves. Compare it with the
 * independent outgoing root and the cubics surrounding each joint hit.
 */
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
  const neighbours = (number: number, component: number) => {
    const curve = motion.curves[number];
    if (!curve) return [];
    const { times: knots, coefficients, width } = curve;
    const spans = [];
    for (let i = 1; i < knots.length; ++i) {
      const start = knots[i - 1]!;
      const end = knots[i]!;
      if (!times.some((at) => knots[Math.max(0, i - 2)]! <= at && at <= knots[Math.min(knots.length - 1, i + 1)]!)) continue;
      const h = end - start;
      const offset = 4 * ((i - 1) * width + component);
      const v = coefficients[offset + 1]!;
      const a = 2 * coefficients[offset + 2]!;
      const j = 6 * coefficients[offset + 3]!;
      spans.push({ start, end, h, rate: [v, v + h * (a + j * h / 2)], acceleration: [a, a + j * h] });
    }
    return spans;
  };
  return JSON.stringify({
    impacts, rates,
    joints: Array.from(arm.coordinates, (curve, i) => [arm.rig.coordinates[i]!.of, neighbours(curve, 0)]),
    pad: pad.placements.map((one) => one.type === "free" ? neighbours(one.place, 2) : one),
  });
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
    reasons.push(traceActFailure(played), transfer(played), JSON.stringify({ impacts, pairs, states }));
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

describe("One blow on bodies of every kind", (): void => {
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
    const placed = placePerson({
      id: "person", person: "m-average", at: ORIGIN,
      // A joint whose start is not stated would begin at its turn, with the forearm folded up to the trunk.
      values: [{ of: "rightUpperArm", axis: "x", value: 0 }, { of: "rightLowerArm", axis: "flexion", value: 0 }],
    });
    const rest = playActs({ seconds: 0.1, gravity: 0, bodies: [placed.body], declarations: [placed.declaration], statements: [] });
    const pose = rest.pose("person", 0);
    return { ...placed, front: pose("leftSole").position, rear: pose("rightSole").position };
  }
  let standing: ReturnType<typeof standingPerson> | undefined;
  afterAll(() => { standing = undefined; });

  test.each([0, 0.4])("a person strikes from a front foot that stands %d m further ahead", (ahead): void => {
    standing ??= standingPerson();
    const { body, declaration, height, front, rear } = standing;
    checkHand(body, height, front, rear, ahead, [declaration]);
  });

  test.each([0, 0.4])("two bearing legs place the striking hand with the front foot %d m ahead", (ahead) => {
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
    const played = playActs({
      seconds: 1.6, bodies: [ground, body, pad], declarations,
      statements: [handStrike(front, rear, ahead, target)],
    }, (one) => traceBearings(one, "person", ["leftSole", "rightSole", "rightPalm"]));
    // The rear sole never releases. Read its vertical error on both sides
    // of each change in the front bearing, and inside the next stance.
    const turn = played.second("blow/turn");
    const hit = played.second("blow/contact");
    for (const second of [turn / 2, turn, (turn + hit) / 2, hit])
      for (const side of ["left", "right"] as const)
        assertNear(played.frame("person", "rightSole", second, side).position.y, 0,
          () => `rear sole at ${second} s on the ${side}: ${traceBearings(played, "person", ["rightSole"])}`);
    assertNear(distanceOf(played.frame("person", "leftSole", 1).position, foothold), 0, "front foot");
    assertNear(distanceOf(played.frame("person", "rightSole", 1).position, { ...rear, y: 0 }), 0, "rear foot");
    assertNear(distanceOf(played.frame("person", "rightPalm", 1).position, target), 0, "target");
    assertInRange(played, "person", 0.6, 1.4);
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
    const played = playActs({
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
    const answers = played.report.statements.find(({ statement }) => statement.path.at(-1) === "speed")?.answers ?? [];
    const told = answers.find(({ outcome }) => outcome.type === "nearest" || outcome.type === "impossible")?.outcome;
    assert.ok(told?.type === "nearest" || told?.type === "impossible", JSON.stringify(answers));
    assertNear(Math.abs(told.remains.value), 6.18 - speed, "metres per second that are told", 0.05);
  });

  test("a horse kicks behind it while three hooves stand", (): void => {
    const { body, declaration, height } = placeHorse({ id: "horse", horse: "horse", at: ORIGIN });
    const hoof: IAutoMovieVector3 = playActs({ seconds: 0.1, gravity: 0, bodies: [body], declarations: [declaration], statements: [] }).frame("horse", "leftHind", 0).position;
    checkHoof(body, height, hoof, [declaration]);
  });

  test("three planted feet hold the trunk as the fourth kicks backwards", () => {
    const height = 0.52;
    const walker = placeWalker({ id: "horse", legs: 4, height, speed: 0 });
    assert.ok(walker.rig.type === "rig");
    const names = ["leftFore", "rightFore", "leftHind", "rightHind"];
    const sites = walker.rig.sites!.map((site) => site.id.startsWith("foot")
      ? { ...site, id: names[Number(site.id.slice(4))]! } : site);
    // In stance each two-bar leg ends directly below its hip.
    checkHoof({ ...walker, rig: { ...walker.rig, sites } }, height, { x: 0.1, y: 0, z: -0.25 }, []);
  });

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
      place: { x: -0.04 * height, y: 0, z: 0.08 * height }, spread: { distance: 0.01, angle: 1 },
    };
    let staging!: IAutoMovieStaging;
    const { played, errors } = drawActs({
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
        hoofStrike(target, {
          from: { type: "instant", id: "shifts/end" },
          free: [settled("trunk", during({ type: "instant", id: "kick/begin" }, { type: "instant", id: "kick/turn" }), root)],
        }),
      ],
    });
    // A failed support check still returns the nearest play. Check its strike and
    // planted sites before requesting any optional load diagnostics.
    const reasons = errors.map(({ kind, path, reason }) => `${kind} at ${path}: ${reason}`);
    const check = (verify: () => void): void => {
      try {
        verify();
      } catch (error) {
        if (!(error instanceof assert.AssertionError)) throw error;
        reasons.push(error.message);
      }
    };
    const contact = 0.8 + shifts;
    const start = played.pose("horse", 0);
    const hit = played.pose("horse", contact);
    check(() => assert.equal(played.second("kick/begin"), shifts));
    // The clock sums the shift, preparation and delivery. One binary64 step at 1.3 s is 2^-52 s.
    check(() => assertNear(played.second("kick/contact"), 1.3, "contact time", Number.EPSILON));
    check(() => assertNear(distanceOf(hit("leftHind").position, target), 0, "target"));
    for (const end of stands)
      check(() => assertNear(distanceOf(hit(end).position, start(end).position), 0, `${end} stands`));
    check(() => assertNear((played.frame("horse", "leftHind", contact - 0.0005).position.z - played.frame("horse", "leftHind", contact + 0.0005).position.z) / 0.001, 4, "speed", 0.3));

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
      check(() => assert.deepEqual(paths.sort(), released
        ? ["kick/bearing0", "kick/bearing1", "kick/bearing2"]
        : ["shifts/way/touch0", "shifts/way/touch1", "shifts/way/touch2", "shifts/way/touch3"]));
      const pose = played.pose("horse", sample);
      for (const end of released ? stands : [...stands, "leftHind"])
        check(() => assertNear(distanceOf(pose(end).position, start(end).position), 0, `${end} at ${second} ${side}`));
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

interface IHeight {
  readonly second: number;
  readonly y: number;
  readonly vy: number;
}

/** Bound the displacement by free fall from the start and by reversed free fall from the end. */
function supportMargin(a: IHeight, b: IHeight, gravity: number) {
  const h = b.second - a.second;
  const fall = gravity * h * h / 2;
  return {
    from: a.second, to: b.second,
    height: b.y - a.y - a.vy * h + fall,
    braking: a.y - b.y + b.vy * h + fall,
    speed: b.vy - a.vy + gravity * h,
  };
}

test("the four-hoof descent before release violates support even without fitting a load curve", () => {
  // Published centre and rate of the 640 kg rig, not the motion of its root.
  const a = { second: CLOSING_START, y: 1.2803687176397816, vy: 0.001717174481834086 };
  const mid = { second: 0.49946837036637773, y: 1.280364870, vy: -0.011797247207305205 };
  const b = { second: 0.5, y: 1.2803608225663543, vy: 0.0009208187027482556 };
  const whole = supportMargin(a, b, 9.81);
  assert(whole.height < -0.00000417 && whole.speed > 0);
  assert(supportMargin(a, mid, 9.81).speed < -0.008);
  assert(supportMargin(mid, b, 9.81).speed > 0);
  // The reversed observation passes the forward tests but would have
  // to decelerate faster than gravity to reach the recorded final speed.
  const reverse = supportMargin({ ...b, second: a.second, vy: -b.vy }, { ...a, second: b.second, vy: -a.vy }, 9.81);
  assert(reverse.height > 0 && reverse.speed > 0 && reverse.braking < -0.00000417);
  // The endpoint cubic is a separate diagnostic. Its initial normal force
  // is not the mean force inferred from the measured midpoint velocity.
  const h = b.second - a.second;
  const initial = (6 * (b.y - a.y) / h - 4 * a.vy - 2 * b.vy) / h;
  const mean = (mid.vy - a.vy) / (mid.second - a.second);
  assertNear(640 * (initial + 9.81), -25781.48, "initial cubic force in newtons", 0.01);
  assertNear(640 * (mean + 9.81), -9990.88, "first half mean force in newtons", 0.01);
  const minimum = (4 * a.vy + 2 * b.vy - 9.81 * h) * h / 6;
  assertNear((minimum - (b.y - a.y)) * 1e6, 7.59023, "minimum fixed-rate correction in micrometres", 0.00001);

  // Exact splits of a free fall and of uniform motion in zero gravity.
  for (const [gravity, first, middle, last] of [
    [8, { second: 0, y: 2, vy: 1 }, { second: 0.25, y: 2, vy: -1 }, { second: 0.5, y: 1.5, vy: -3 }],
    [0, { second: 0, y: 2, vy: 1 }, { second: 0.25, y: 2.25, vy: 1 }, { second: 0.5, y: 2.5, vy: 1 }],
  ] as const)
    for (const span of [supportMargin(first, middle, gravity), supportMargin(middle, last, gravity), supportMargin(first, last, gravity)]) {
      assert.equal(span.height, 0);
      assert.equal(span.braking, 0);
      assert.equal(span.speed, 0);
    }
});

test.each([0, STAGE_GRAVITY])("a moving heavy hind leg changes the centre below a fixed root at gravity %s", (gravity) => {
  const body = placeWalker({ id: "carrier", legs: 4, height: 0.52, speed: 0 });
  assert(body.rig.type === "rig");
  const swing = body.start?.values?.find(({ of, axis }) => of === "hip2" && axis === "swing");
  assert(swing);
  const links = body.rig.links.map((link) => link.id === "thigh2" ? {
    ...link,
    mass: {
      mass: 60, centre: { x: 0, y: -0.15, z: 0 },
      products: ORIGIN, moments: { x: 0.45, y: 0.01, z: 0.45 },
    },
  } : link);
  const close = { type: "instant", id: "close" } as const;
  const played = playActs({
    seconds: 1, gravity, bodies: [{ ...body, fixed: true, rig: { ...body.rig, links } }],
    statements: [{
      id: "lower", type: "base", body: body.id, during: during(STAGE_START, close),
      pace: { type: "eased" },
      keys: [{ at: STAGE_START, values: [swing] }, { at: close, values: [{ ...swing, value: 0 }] }],
    }],
  });
  const { rig } = played.motion.bodies[0]!;
  let reads = 0;
  const counted = rig.rig.links.map((link) => ({ ...link, get mass() { ++reads; return link.mass; } }));
  const weigh = readMassHeight({ ...rig, rig: { ...rig.rig, links: counted } });
  assert.equal(reads, links.length);
  const sample = (second: number) => {
    const state = played.reader.read({ second, rates: true }).bodies[0];
    assert(state?.type === "present");
    assertNear(state.frames[1]!, 0.52, "fixed root", 1e-12);
    const mass = weigh(state);
    assert(mass && mass.total === 80);
    return mass;
  };
  // One quarter of the mass stays at 0.52 m. Three quarters move from 0.39 m to 0.37 m.
  assertNear(sample(0).y, 0.4225, "bent leg", 1e-12);
  assertNear(sample(1).y, 0.4075, "vertical leg", 1e-12);
  const middle = sample(0.5);
  assert(middle.vy < 0 && middle.y > 0.4075 && middle.y < 0.4225);
  for (const count of [8, 16]) {
    for (let i = count; i >= 0; --i) sample(i / count);
    assert.deepEqual(sample(0.5), middle);
    assert.equal(reads, links.length, "each mass was resolved once, before reading");
  }
});

// Exercise the failure diagnostic independently of the horse solver. An unmoving
// four-foot walker has all its mass at the trunk, with no vertical impulse.
test.each([8, 16])("Isolate the four hoof support failure before the strike target is evaluated, %i intervals", (count) => {
  const { played } = drawActs({
    seconds: 1, gravity: 0, bodies: [placeWalker({ id: "walker", legs: 4, height: 0.52, speed: 0 })], statements: [],
  });
  const body = played.motion.bodies[0]!;
  let reads = 0;
  const links = body.rig.rig.links.map((link) => ({ ...link, get mass() { ++reads; return link.mass; } }));
  const motion = { ...played.motion, bodies: [{ ...body, rig: { ...body.rig, rig: { ...body.rig.rig, links } } }] };
  traceBearings({ ...played, motion }, "walker", []);
  assert.equal(reads, 0);
  for (let i = 0; i < count; ++i) {
    const interval = { start: i / count, end: (i + 1) / count };
    const samples: [number, string][] = [];
    const trace = traceBearings({
      ...played, motion, report: {
        ...played.report, limits: [{
          limit: { type: "limit", body: "walker", part: "root", field: "support", limit: { unit: "m", value: 0 } },
          answer: {
            worst: interval.start, part: null, interval,
            outcome: { type: "nearest", remains: { unit: "m", value: -0.01 }, against: [] },
          },
        }],
      },
    }, "walker", ["foot0", "foot1", "foot2", "foot3"], [], (second, side) => { samples.push([second, side]); });
    for (const at of [interval.start, (interval.start + interval.end) / 2, interval.end])
      assert.deepEqual(samples.filter(([t]) => t === at), [[at, "left"], [at, "right"]]);
    const { pressure } = JSON.parse(trace);
    assert.equal(pressure?.mass, 20);
    assert.deepEqual(pressure.samples, [[0.52, 0], [0.52, 0], [0.52, 0]]);
    assert.equal(pressure.momentum.delta, 0);
    assert.equal(pressure.secant.residual, 0);
  }
  assert.equal(reads, count * links.length);
});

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
