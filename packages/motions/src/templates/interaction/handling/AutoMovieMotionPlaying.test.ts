import { AutoMovieCompiler } from "@automovie/compiler";
import { nclose, vclose } from "@automovie/config";
import { AutoMovieGeometryCubicPieceOperations as Cubic, AutoMovieGeometryQuaternion as Q, AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type {
  IAutoMovieFrameReference,
  IAutoMovieResolvedFrame,
  IAutoMovieStagedMotion,
  IAutoMovieStaging,
  IAutoMovieStagingBody,
  IAutoMovieStagingGroup,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieKinematicsFramePlaying, AutoMovieKinematicsStagingReading } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";

import { LEVEL } from "../../../internal/statement/LEVEL";
import { OPEN_TURNS } from "../../../internal/statement/OPEN_TURNS";
import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { held } from "../../../internal/statement/held";
import { onPart } from "../../../internal/statement/onPart";
import { shifted } from "../../../internal/statement/shifted";
import { STAGE_GRAVITY } from "../../../internal/test/staging/STAGE_GRAVITY";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { drawActs } from "../../../internal/test/staging/drawActs";
import { placeModel } from "../../../internal/test/staging/placeModel";
import { playingArm } from "../../../internal/test/staging/playingArm";
import { playingNeck } from "../../../internal/test/staging/playingNeck";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";
import { AutoMovieMotionReach } from "../../../primitives/target/AutoMovieMotionReach";
import { AutoMovieMotionFingerActs } from "./AutoMovieMotionFingerActs";
import { AutoMovieMotionHandling } from "./AutoMovieMotionHandling";

const session = useStageCompiler();
const key = onPart("piano", "key40");
const board = onPart("piano", "board");
const wrist = onPart("a", "rightHand");
const normal: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const rest: IAutoMovieFrameReference = { type: "carried", frame: held(key, STAGE_START), from: held(board, STAGE_START), to: board };

/** The two slides are independent. The key moves down relative to its own carrier. */
function keyboard(moving: boolean): IAutoMovieStagingBody {
  return {
    id: "piano", fixed: true, start: { in: { type: "world" }, place: { position: ORIGIN, rotation: LEVEL } },
    rig: {
      type: "rig", id: "keyboard",
      links: ["platform", "board", "key"].map((id) => ({ id, mass: null, solids: [] })),
      joints: [
        {
          id: "travel", parent: "platform", child: "board", frame: { position: ORIGIN, rotation: LEVEL },
          motion: { type: "axes", axes: moving ? [
            { id: "across", motion: "slide", direction: { x: 1, y: 0, z: 0 }, range: null, rest: 0 },
          ] : [] },
        },
        {
          id: "dip", parent: "board", child: "key",
          frame: { position: moving ? { x: -0.16, y: 1.02, z: 0.32 } : { x: -0.18, y: 1.4, z: 0.625 }, rotation: LEVEL },
          motion: { type: "axes", axes: [
            { id: "down", motion: "slide", direction: { x: 0, y: -1, z: 0 }, range: { least: 0, most: 0.01 }, rest: 0 },
          ] },
        },
      ],
      sites: [{ id: "key40", surface: { type: "point" }, on: { type: "link", id: "key", frame: { position: ORIGIN, rotation: LEVEL } } }],
    },
  };
}

function travel(body: string, of: string): IAutoMovieStagingGroup {
  return AutoMovieMotionPosture.play({
    id: body + "Moves", from: STAGE_START, body, rank: 0, pace: { type: "keyed" },
    keys: [{ when: 0, values: [{ of, value: 0, rate: 0.5 }] }, { when: 1, values: [{ of, value: 0.5, rate: 0.5 }] }],
  });
}

function voice(
  id: string,
  end: IAutoMovieFrameReference,
  sites: AutoMovieMotionHandling.IPlay.IVoice["sites"],
): AutoMovieMotionHandling.IPlay.IVoice {
  return { id, end, sites, hold: OPEN_TURNS, force: 0, clear: 0 };
}

function play(voices: AutoMovieMotionHandling.IPlay["voices"]): IAutoMovieStagingGroup {
  return AutoMovieMotionHandling.play({ id: "plays", from: STAGE_START, stance: UNSTATED, supports: [], voices });
}

function stage(bodies: readonly IAutoMovieStagingBody[], acts: readonly IAutoMovieStagingGroup[]): IAutoMovieStaging {
  return {
    type: "staging", id: "press", tolerance: { distance: 0.001, angle: 0.5, time: 0.001 },
    gravity: { x: 0, y: -STAGE_GRAVITY, z: 0 }, clearance: null, end: { type: "instant", id: "close" }, bodies,
    statements: [
      { type: "instant", id: "start", at: { type: "second", second: 0 } },
      { type: "instant", id: "close", at: { type: "second", second: 1 } },
      ...acts,
    ],
  };
}

function press(moving: boolean, missing = false): IAutoMovieStaging {
  // The wrist aims above the released key while the digit follows its moving surface.
  return stage([playingArm(moving, missing), keyboard(moving)], [
    ...(moving ? [travel("a", "hips"), travel("piano", "travel")] : []),
    AutoMovieMotionPosture.play({
      id: "dips", from: STAGE_START, body: "piano", rank: 0, pace: { type: "keyed" },
      keys: [
        { when: 0.2875, values: [{ of: "dip", value: 0, rate: 0 }] },
        { when: 0.0125, values: [{ of: "dip", value: 0.01, rate: 0 }] },
        { when: 0.25, values: [{ of: "dip", value: 0.01, rate: 0 }] },
        { when: 0.0125, values: [{ of: "dip", value: 0, rate: 0 }] },
      ],
    }),
    play([voice("press", onPart("a", moving ? "indexTipRight" : "thumbTipRight"), [{ on: key, when: 0.2875, lasts: 0.275 }])]),
    ...(moving ? [AutoMovieMotionReach.bring({
      id: "over", from: STAGE_START, end: shifted(wrist, { x: -0.14 }), target: rest, arrives: 0.2875, stays: null, stance: UNSTATED,
      hold: { turnX: { type: "held", value: 0 }, turnY: { type: "bounded", least: -180, most: 180 }, turnZ: { type: "held", value: 0 } },
    })] : []),
  ]);
}

function site(motion: IAutoMovieStagedMotion, frame: IAutoMovieResolvedFrame): readonly (string | undefined)[] {
  assert.equal(frame.type, "fixed");
  const body = motion.bodies[frame.body];
  assert.ok(body);
  return [body.id, body.rig.rig.sites?.[frame.site]?.id, body.rig.links[frame.link]?.id];
}

/** Follow the same references the solver received, with that staging's own tolerance. */
function perform(staging: IAutoMovieStaging, frames: readonly IAutoMovieFrameReference[], compiler: AutoMovieCompiler = session.compiler()) {
  const compiled = compiler.staging.compile({ staging });
  if (compiled.value === null) assert.fail(JSON.stringify(compiled));
  const { motion, report } = compiled.value;
  const read = AutoMovieKinematicsStagingReading.read({
    staging, rigs: Object.fromEntries(motion.bodies.map(({ id, rig }) => [id, rig])),
  });
  if (!read.success) assert.fail(JSON.stringify(read.errors));
  const goal = read.value.statements.find(({ statement }) => statement.type === "goal")?.statement;
  const distance: number = staging.tolerance.distance;
  const player = AutoMovieKinematicsFramePlaying.prepare({
    motion, tolerance: distance,
    frames,
  });
  if (!player.success) assert.fail(JSON.stringify(player.errors));
  const sample = (second: number, side: "left" | "right" = second === 1 ? "left" : "right") => player.value.read({ second, side }).map((frame) => {
    assert.ok(frame);
    return frame.at;
  });
  return { motion, report, statements: read.value.statements, goal, sample, distance, errors: compiled.success ? [] : compiled.errors };
}

/** Read the actual slider pieces on either side of a reported or sampled miss. */
function dipAt({ motion, report }: ReturnType<typeof perform>, second: number) {
  const piano = motion.bodies.find(({ id }) => id === "piano");
  assert.ok(piano);
  const axis = piano.rig.coordinates.findIndex(({ of }) => of === "dip");
  const curve = motion.curves[piano.coordinates[axis]!];
  assert.ok(curve);
  const { times, coefficients } = curve;
  const pieces = Array.from(times).flatMap((start, index) => {
    const end = times[index + 1];
    return end !== undefined && start <= second && second <= end
      ? [{ start, end, coefficients: Array.from(coefficients.subarray(4 * index, 4 * index + 4)) }]
      : [];
  });
  const rounds = report.rounds.filter(({ interval }) => interval.start <= second && second <= interval.end);
  const sides = (["left", "right"] as const).map((side) => {
    const at = Cubic.locateCurvePiece(times, second, side, curve.repeats?.count);
    const offset: number = 4 * at.piece;
    return {
      side, piece: at.piece, local: at.seconds,
      value: Cubic.cubicValue(coefficients, offset, at.seconds) + at.pass * (curve.repeats?.rise[0] ?? 0),
      rate: at.outside ? 0 : Cubic.cubicRate(coefficients, offset, at.seconds),
      acceleration: at.outside ? 0 : Cubic.cubicAcceleration(coefficients, offset, at.seconds),
    };
  });
  const corrections = report.corrections?.filter(({ body, coordinate, interval }) =>
    body === "piano" && coordinate?.of === "dip" && interval.start <= second && second <= interval.end);
  return { second, sides, pieces, rounds, corrections };
}

/** Keep unavailable rate evidence distinct from measured positional misses. */
function describePress(run: ReturnType<typeof perform>) {
  const answers = run.report.statements.flatMap(({ statement, answers }) =>
    answers.flatMap(({ part, interval, worst, outcome }) =>
      outcome.type === "met" ? [] : [{ path: statement.path, part, interval, worst, outcome }]));
  const witnesses = new Set(answers.flatMap(({ worst }) => worst === null ? [] : [worst]));
  return { answers, witnesses: Array.from(witnesses, (second) => dipAt(run, second)) };
}

describe("Declared key contacts", (): void => {
  let moving: ReturnType<typeof perform>;
  beforeAll((): void => {
    moving = perform(press(true), [wrist, key, onPart("a", "indexTipRight"), onPart("a", "hips"), shifted(rest, { x: 0.14 })]);
  });

  test("the measured tip gives no support and stays from the start of travel until release", (): void => {
    const { motion, statements } = moving;
    assert.equal(motion.relations.length, 1);
    const relation = motion.relations[0]!;
    assert.deepEqual(site(motion, relation.a), ["piano", "key40", "key"]);
    assert.deepEqual(site(motion, relation.b), ["a", "indexTipRight", "rightIndexDistal"]);
    assert.ok(nclose(relation.interval.start, 0.2875, 1e-12));
    assert.ok(nclose(relation.interval.end, 0.5625, 1e-12));
    const touch = statements.find(({ statement }) => statement.type === "relation")?.statement;
    assert.ok(touch?.type === "relation");
    assert.deepEqual(touch.load, { type: "force", normal: 0 });
  });

  test("the wrist starts level, can turn about the key normal and follows the carrier without a return", (): void => {
    const { sample, goal } = moving;
    assert.ok(vclose(sample(0)[0]!.position, { x: -0.72, y: 1.4, z: 0 }, 1e-12));
    assert.ok(goal?.type === "goal" && goal.aim.type === "frame");
    assert.ok(goal.aim.in.type === "carried" && goal.aim.in.frame.type === "held" && goal.aim.in.from.type === "held");
    assert.deepEqual(goal.aim.in.frame.frame, key);
    assert.deepEqual(goal.aim.in.from.frame, board);
    assert.deepEqual(goal.aim.in.to, board);
    assert.deepEqual(goal.aim.frame, shifted(wrist, { x: -0.14 }));
    assert.deepEqual(goal.aim.hold, {
      turnX: { type: "held", value: 0 }, turnY: { type: "bounded", least: -180, most: 180 }, turnZ: { type: "held", value: 0 },
    });
    const pressed = sample(0.45)[4]!;
    assert.ok(vclose(Q.rotateVector(pressed.rotation, normal), normal, 1e-12));
    assert.ok(vclose(sample(1)[4]!.position, { ...pressed.position, x: pressed.position.x + 0.275 }, 1e-12));
  });

  test.each([0.2875, 0.3, 0.45, 0.5625])("the planned tip follows the undepressed key at %d seconds", (second): void => {
    const [, target, , hips, planned] = moving.sample(second);
    assert.ok(target && hips && planned);
    const tip = V.add(planned.position, Q.rotateVector(planned.rotation, { x: -0.14, y: 0, z: 0 }));
    const expected = { x: 0.5 * second - 0.16, y: 1.02, z: 0.32 };
    assert.ok(vclose(tip, expected, 1e-12), JSON.stringify({ second, tip, expected }));
    assert.ok(nclose(hips.position.x, 0.5 * second, 1e-12), `the hips are ${hips.position.x - 0.5 * second} m off`);
    assert.ok(vclose(target.position, { ...expected, y: second >= 0.3 && second <= 0.55 ? 1.01 : 1.02 }, 1e-12), JSON.stringify({ second, target, expected }));
  });

  test("the fingertip follows the key through the last stroke before release", () => {
    // Read the end of the hold as finely as the adjacent release, independently
    // of the report's witness and of the span chosen for correction.
    const width = 0.5625 - 0.55;
    for (const share of [1, 0.75, 0.5, 0.25, 0]) {
      const second = 0.55 - share * width;
      const [, target, finger] = moving.sample(second);
      assert.ok(target && finger);
      const gap = V.distance(target.position, finger.position);
      if (gap > moving.distance)
        assert.fail(JSON.stringify({ gap, target, finger, ...dipAt(moving, second) }));
    }
  });

  test("the index tip reaches the depressed moving key within the solver's distance", (): void => {
    const [, target, index] = moving.sample(0.3);
    assert.ok(target && index);
    const error: number = V.distance(index.position, { x: -0.01, y: 1.01, z: 0.32 });
    assert.ok(error <= moving.distance, JSON.stringify({ error, index, target }));
    assert.ok(V.distance(index.position, target.position) <= moving.distance, JSON.stringify({ index, target, distance: moving.distance }));
    assert.deepEqual(moving.errors, [], JSON.stringify({
      second: 0.3, target, index, error, distance: moving.distance, errors: moving.errors, ...describePress(moving),
    }));
  });
});

describe("Declared digit offsets", (): void => {
  test("a missing measured site is named in the findings", (): void => {
    const result = session.compiler().staging.compile({ staging: press(true, true) });
    assert.equal(result.success, false);
    assert.match(JSON.stringify(result.errors), /indexTipRight/);
  });

  test("the off-axis thumb reaches the pressed key near full extension", (): void => {
    const fixed = perform(press(false), [onPart("a", "thumbTipRight"), key]);
    const [thumb, target] = fixed.sample(0.3);
    assert.ok(thumb && target);
    const error: number = V.distance(thumb.position, { x: -0.18, y: 1.39, z: 0.625 });
    assert.ok(error <= fixed.distance, JSON.stringify({ error, thumb, target }));
    assert.ok(V.distance(thumb.position, target.position) <= fixed.distance);
    assert.deepEqual(fixed.errors, []);
  });
});

describe("Declared fret planes", (): void => {
  const stops = [
    ["indexTipRight", "string3Fret4", { x: -0.22, y: 1.25, z: 0.36 }],
    ["middleTipRight", "string2Fret5", { x: -0.2, y: 1.23, z: 0.36 }],
  ] as const;
  const stop = ([tip, fret]: (typeof stops)[number]) => voice(tip, onPart("a", tip), [{ on: onPart("guitar", fret), when: 0.3, lasts: 0.5 }]);
  const chord = (reverse: boolean) => {
    const neck = placeModel({ declaration: playingNeck(false), at: ORIGIN, fixed: true });
    const declared = session.compiler().replace([neck.declaration]);
    assert.ok(declared.success);
    const first = stop(stops[0]);
    const second = stop(stops[1]);
    return perform(stage([playingArm(false), neck.body], [play(reverse ? [second, first] : [first, second])]),
      stops.flatMap(([tip, fret]) => [onPart("a", tip), onPart("guitar", fret)]));
  };

  test("a plane parallel to the string has no unique stop", (): void => {
    const result = session.compiler().model.product(playingNeck(true), { type: "contacts" });
    assert.equal(result.success, false);
    assert.match(JSON.stringify(result.errors), /intersection|parallel/iu);
  });

  describe.each([false, true])("reversed declaration order %s", (reverse): void => {
    let staged: ReturnType<typeof chord>;
    beforeAll((): void => { staged = chord(reverse); });
    for (const [i, [tip, fret, expected]] of stops.entries()) {
      test(`the target of ${tip} is the string-plane intersection at ${fret}`, (): void => {
        const point = staged.sample(0.4)[2 * i + 1]!.position;
        assert.ok(vclose(point, expected, 1e-12), JSON.stringify({ point, expected }));
      });
      test(`the reached ${tip} is on ${fret} while both tips press`, (): void => {
        const reached = staged.sample(0.4)[2 * i]!.position;
        const error: number = V.distance(reached, expected);
        assert.ok(error <= staged.distance, JSON.stringify({ tip, fret, error, reached, expected }));
        assert.equal(staged.motion.relations.length, 2);
        assert.deepEqual(staged.errors, []);
      });
    }
  });
});

/** Independent sliders exercise the clocks without an arm solver or an automatic fingering policy. */
function pad(id: string, sites: readonly string[], moving: boolean): IAutoMovieStagingBody {
  return {
    id, fixed: true, start: { in: { type: "world" }, place: { position: ORIGIN, rotation: LEVEL } },
    rig: {
      type: "rig", id,
      links: ["post", "bar"].map((link) => ({ id: link, mass: null, solids: [] })),
      joints: [{
        id: "across", parent: "post", child: "bar", frame: { position: ORIGIN, rotation: LEVEL },
        motion: { type: "axes", axes: moving ? [
          { id: "x", motion: "slide", direction: { x: 1, y: 0, z: 0 }, range: { least: -1, most: 1 }, rest: 0 },
        ] : [] },
      }],
      sites: sites.map((name, i) => ({
        id: name, surface: { type: "point" },
        on: { type: "link", id: "bar", frame: { position: { x: i * 0.02, y: 0, z: 0 }, rotation: LEVEL } },
      })),
    },
  };
}

describe("Carrier plan and driven key", (): void => {
  test.each(["motors", "contact", "wrist", "rates", "driven"])("the same travel and dip samples with %s", (kind): void => {
    const source = press(true);
    const staging: IAutoMovieStaging = {
      ...source,
      statements: [...source.statements, ...(kind === "driven" ? [0.2875, 0.3, 0.55, 0.5625] : []).map((second, i) => ({
        type: "instant" as const, id: "drive" + i, at: { type: "second" as const, second },
      }))].filter(({ id }) =>
        !(id === "plays" && kind === "motors") && !(id === "over" && (kind === "motors" || kind === "contact")),
      ).map((act) => {
        if (kind === "driven" && act.id === "dips") return {
          type: "base", id: act.id, body: "piano", pace: { type: "keyed" }, correction: { by: [] },
          during: { type: "interval", from: STAGE_START, to: { type: "instant", id: "close" } },
          keys: [0, 0.01, 0.01, 0].map((value, i) => ({
            at: { type: "instant" as const, id: "drive" + i }, values: [{ of: "dip", value, rate: 0 }],
          })),
        };
        if ((kind !== "rates" && kind !== "driven") || (act.id !== "aMoves" && act.id !== "pianoMoves")) return act;
        return {
          type: "path", id: act.id, rank: 0, pace: { type: "keyed" },
          during: { type: "interval", from: STAGE_START, to: { type: "instant", id: "close" } },
          course: {
            type: "rate", rate: 0.5,
            coordinate: act.id === "aMoves" ? { body: "a", of: "hips" } : { body: "piano", of: "travel" },
          },
        };
      }),
    };
    const frames = [rest, board, onPart("a", "hips"), key, onPart("a", "indexTipRight")];
    const run = perform(staging, frames);
    const times = [0.2875, 0.3, 0.45, 0.55, 0.5625];
    const sides = ["left", "right"] as const;
    if (kind === "wrist" || kind === "rates") {
      const compiler = new AutoMovieCompiler();
      try {
        const clean = perform(staging, frames, compiler);
        for (const second of times)
          for (const side of sides)
            assert.deepEqual(run.sample(second, side), clean.sample(second, side), `${kind} in a fresh session at ${second} s from the ${side}`);
        assert.deepEqual(run.report.statements, clean.report.statements);
        assert.deepEqual(run.errors, clean.errors);
      } finally {
        compiler.close();
      }
    }
    const rows = times.flatMap((second) => sides.map((side) => {
      const [plan, base, hips, surface, finger] = run.sample(second, side);
      assert.ok(plan && base && hips && surface && finger);
      const x: number = 0.5 * second;
      const expected = { x: x - 0.16, y: 1.02, z: 0.32 };
      const down = { ...expected, y: second >= 0.3 && second <= 0.55 ? 1.01 : 1.02 };
      return {
        second, side, plan: V.distance(plan.position, expected), base: base.position.x - x, hips: hips.position.x - x,
        surface: V.distance(surface.position, down), dip: surface.position.y - down.y, tip: V.distance(finger.position, down),
      };
    }));
    const fits = (row: (typeof rows)[number]) =>
      row.plan <= 1e-12 && Math.abs(row.base) <= 1e-12 && Math.abs(row.hips) <= 1e-12 && row.surface <= 1e-12;
    const detail = () => JSON.stringify({
      kind, first: rows.find((row) => !fits(row)), rows,
      dips: times.filter((time) => rows.some((row) => row.second === time && !fits(row))).map((second) => dipAt(run, second)),
      ...describePress(run), errors: run.errors,
    });
    if (!rows.every(fits)) assert.fail(detail());
    assert.deepEqual(run.errors, [], run.errors.length ? detail() : undefined);
  });

  test("both index tips already on their wires hold from the opening instant", (): void => {
    const left = pad("left", ["indexTip"], true);
    const { played, errors } = drawActs({
      bodies: [
        pad("right", ["indexTip"], true),
        { ...left, start: { in: { type: "world" }, place: { position: { x: 0.02, y: 0, z: 0 }, rotation: LEVEL } } },
        pad("harp", ["wire70", "wire72"], false),
      ],
      statements: (["right", "left"] as const).map((id, i) => AutoMovieMotionContact.rest({
        id, from: STAGE_START, a: onPart("harp", i === 0 ? "wire70" : "wire72"), b: onPart(id, "indexTip"),
        hold: OPEN_TURNS, lasts: 0.4, stance: UNSTATED, load: { type: "force", normal: 0 },
      })),
    });
    assert.deepEqual(errors, []);
    assert.deepEqual(played.motion.relations.map(({ a, b }) => [site(played.motion, b)[0], site(played.motion, a)[1]]),
      [["right", "wire70"], ["left", "wire72"]]);
    for (const { interval } of played.motion.relations)
      assert.ok(nclose(interval.start, 0, 1e-12) && nclose(interval.end, 0.4, 1e-12));
  });
});

describe("Declared contact clocks", (): void => {
  const right = onPart("right", "indexTip");
  const left = onPart("left", "indexTip");
  const hands = [pad("right", ["indexTip"], true), pad("left", ["indexTip", "middleTip"], true)];

  test("typing preserves entry, a half-second pause, a return and successive use of one digit", (): void => {
    function typing(pause: number, oneHand: boolean) {
      const f = { on: onPart("kb", "f"), when: 0.45, lasts: 0.1 };
      const j = { on: onPart("kb", "j"), when: (oneHand ? 0.1 : 0.65) + pause, lasts: 0.1 };
      const { played, errors } = drawActs({
        bodies: [...hands, pad("kb", ["f", "j"], false)],
        statements: [AutoMovieMotionFingerActs.text({
          id: "types", from: STAGE_START, stance: UNSTATED, places: [],
          voices: oneHand ? [voice("right", right, [f, j])] : [voice("left", left, [f]), voice("right", right, [j])],
          returns: [{ end: right, target: held(right, STAGE_START), arrives: 0.45, stance: UNSTATED }],
        })],
      });
      assert.deepEqual(errors, []);
      const [first, last] = played.motion.relations;
      assert.ok(first && last);
      assert.equal(played.motion.relations.length, 2);
      assert.equal(played.second("types/begin"), 0);
      assert.deepEqual(site(played.motion, first.b).slice(0, 2), [oneHand ? "right" : "left", "indexTip"]);
      assert.deepEqual(site(played.motion, last.b).slice(0, 2), ["right", "indexTip"]);
      assert.deepEqual(site(played.motion, first.a).slice(0, 2), ["kb", "f"]);
      assert.deepEqual(site(played.motion, last.a).slice(0, 2), ["kb", "j"]);
      assert.ok(first.interval.start > 0.35 && first.interval.end < last.interval.start);
      assert.ok(played.second("types/end") > last.interval.end);
      assert.equal(played.motion.interval.end, played.second("types/end"));
      return last.interval.start - first.interval.start;
    }
    const plain = typing(0, false);
    assert.ok(Math.abs(typing(0.5, false) - plain - 0.5) < 1e-12);
    assert.ok(typing(0, true) > 0);
  });

  test("the two index tips touch separate wires together", (): void => {
    const { played, errors } = drawActs({
      bodies: [...hands, pad("harp", ["wire70", "wire72"], false)],
      statements: [play([
        voice("right", right, [{ on: onPart("harp", "wire70"), when: 0, lasts: 0.4 }]),
        voice("left", left, [{ on: onPart("harp", "wire72"), when: 0, lasts: 0.4 }]),
      ])],
    });
    assert.deepEqual(errors, []);
    assert.deepEqual(played.motion.relations.map(({ a, b, interval }) =>
      [site(played.motion, b)[0], site(played.motion, a)[1], interval.start, interval.end]),
    [["right", "wire70", 0, 0.4], ["left", "wire72", 0, 0.4]]);
  });

  test("timed touches start before each press and finish before the named return", (): void => {
    const { played, errors } = drawActs({
      seconds: 3, bodies: [...hands, pad("piano", ["key40", "key44"], false)],
      statements: [
        { type: "instant", id: "play", at: { type: "second", second: 0.8 } },
        { type: "instant", id: "back", at: { type: "second", second: 2.4 } },
        play([voice("right", right, [
          { on: key, when: { type: "instant", id: "play", offset: -0.0125 }, lasts: 0.425 },
          { on: onPart("piano", "key44"), when: 0.075, lasts: 0.425 },
        ])]),
        AutoMovieMotionReach.bring({
          id: "returns", from: { type: "instant", id: "plays/end" }, end: right, target: held(right, STAGE_START),
          arrives: { type: "instant", id: "back" }, stance: UNSTATED,
        }),
      ],
    });
    assert.deepEqual(errors, []);
    assert.equal(played.second("plays/begin"), 0);
    const [a, b] = played.motion.relations;
    assert.ok(a && b);
    assert.ok(a.interval.start > 0 && a.interval.start < 0.8);
    assert.equal(site(played.motion, a.a)[1], "key40");
    assert.equal(site(played.motion, b.a)[1], "key44");
    assert.ok(nclose(a.interval.start + 0.0125, 0.8, 1e-12));
    assert.ok(nclose(b.interval.start + 0.0125, 1.3, 1e-12));
    assert.ok(played.second("plays/end") < 2.4);
    assert.equal(played.second("returns/end"), 2.4);
  });

  test("both frets are held before and throughout two crossings inside the strum window", (): void => {
    const { played, errors } = drawActs({
      bodies: [...hands, pad("neck", ["string3Fret4", "string2Fret5", "string3", "string2"], false)],
      statements: [
        { type: "instant", id: "starts", at: { type: "second", second: 0.7 } },
        { type: "instant", id: "ends", at: { type: "second", second: 1.05 } },
        play([
          voice("index", left, [{ on: onPart("neck", "string3Fret4"), when: 0.58, lasts: 0.64 }]),
          voice("middle", onPart("left", "middleTip"), [{ on: onPart("neck", "string2Fret5"), when: 0.58, lasts: 0.64 }]),
          voice("brush", right, [
            { on: onPart("neck", "string3"), when: { type: "instant", id: "starts", offset: 0.1 }, lasts: 0.01 },
            { on: onPart("neck", "string2"), when: 0.05, lasts: 0.01 },
          ]),
        ]),
      ],
    });
    assert.deepEqual(errors, []);
    const [third, second, first, last] = played.motion.relations;
    assert.ok(third && second && first && last);
    assert.deepEqual([third, second].map(({ a, b }) => [site(played.motion, a)[1], ...site(played.motion, b).slice(0, 2)]),
      [["string3Fret4", "left", "indexTip"], ["string2Fret5", "left", "middleTip"]]);
    assert.deepEqual([first, last].map(({ a, b }) => [site(played.motion, a)[1], site(played.motion, b)[0]]),
      [["string3", "right"], ["string2", "right"]]);
    assert.ok(nclose(first.interval.start, 0.8, 1e-12) && nclose(last.interval.start, 0.86, 1e-12));
    assert.ok(first.interval.start >= played.second("starts") && last.interval.end <= played.second("ends"));
    for (const stop of [third, second]) {
      assert.ok(nclose(stop.interval.start, 0.58, 1e-12));
      assert.ok(stop.interval.end >= last.interval.end);
    }
  });
});
