import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieDeclaration, IAutoMovieRigLink, IAutoMovieStagingBody, IAutoMovieStagingMeetingLaw, IAutoMovieStagingStatement, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { ORIGIN } from "../../internal/statement/ORIGIN";
import { leaning } from "../../internal/statement/leaning";
import { onPart } from "../../internal/statement/onPart";
import { shifted } from "../../internal/statement/shifted";
import { sum } from "../../internal/statement/sum";
import { STAGE_START } from "../../internal/test/staging/STAGE_START";
import { assertEventOrder } from "../../internal/test/staging/assertEventOrder";
import { assertInRange } from "../../internal/test/staging/assertInRange";
import { assertNear } from "../../internal/test/staging/assertNear";
import { distanceOf } from "../../internal/test/staging/distanceOf";
import { drawActs } from "../../internal/test/staging/drawActs";
import { excavatorPose } from "../../internal/test/staging/excavatorPose";
import { handStrike } from "../../internal/test/staging/handStrike";
import { placeBox } from "../../internal/test/staging/placeBox";
import { placeExcavator } from "../../internal/test/staging/placeExcavator";
import { placeReacher } from "../../internal/test/staging/placeReacher";
import { placeStrider } from "../../internal/test/staging/placeStrider";
import { playActs } from "../../internal/test/staging/playActs";
import { reacherTip } from "../../internal/test/staging/reacherTip";
import { traceActFailure } from "../../internal/test/staging/traceActFailure";
import { traceBearings } from "../../internal/test/staging/traceBearings";
import { useStageCompiler } from "../../internal/test/staging/useStageCompiler";
import { worldAt } from "../../internal/test/staging/worldAt";
import type { IAutoMovieMotionWindupJoints } from "../act/IAutoMovieMotionWindupJoints";
import { AutoMovieMotionStrike } from "./AutoMovieMotionStrike";

useStageCompiler();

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

/** The farthest that the arm comes from a second on. Its bar ends in half a ball, whose foremost point is the tip only while the bar is level. */
function farthest(played: ReturnType<typeof playActs>, from: number): number {
  let most: number = -Infinity;
  for (let step = 0; from + step / 100 <= 2.5; step++) {
    const pose = played.pose("arm", from + step / 100);
    const tip = pose("tip").position.z;
    const elbow = pose("far").position.z;
    most = Math.max(most, tip + RADIUS * (1 - (tip - elbow) / LENGTH));
  }
  return most;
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
});

describe("What the touch of a blow does", (): void => {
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
