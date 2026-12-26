import { AutoMovieArchetypeHorse } from "@automovie/archetypes";
import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import { AutoMovieHumanParameters } from "@automovie/human";
import type { IAutoMovieDeclaration, IAutoMovieFrameOffset, IAutoMovieHumanInput, IAutoMovieModelDeclaration, IAutoMovieQuaternion, IAutoMovieStagedMotion, IAutoMovieStaging, IAutoMovieStagingBody, IAutoMovieStagingStatement, IAutoMovieStagingValue, IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieKinematicsEasedStep, AutoMovieKinematicsMotionPlaying } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { afterAll, beforeAll, describe, test } from "vitest";

import { ORIGIN } from "../../internal/statement/ORIGIN";
import { UNSTATED } from "../../internal/statement/UNSTATED";
import { during } from "../../internal/statement/during";
import { HORSE_INPUTS } from "../../internal/test/staging/HORSE_INPUTS";
import type { IPlacedModel } from "../../internal/test/staging/IPlacedModel";
import type { IPlayedActs } from "../../internal/test/staging/IPlayedActs";
import { STAGE_GRAVITY } from "../../internal/test/staging/STAGE_GRAVITY";
import { STAGE_START } from "../../internal/test/staging/STAGE_START";
import { STAGED_PEOPLE } from "../../internal/test/staging/STAGED_PEOPLE";
import { assertInRange } from "../../internal/test/staging/assertInRange";
import { assertNear } from "../../internal/test/staging/assertNear";
import { distanceOf } from "../../internal/test/staging/distanceOf";
import { excavatorPose } from "../../internal/test/staging/excavatorPose";
import { onPart } from "../../internal/statement/onPart";
import { placeBox } from "../../internal/test/staging/placeBox";
import { placeExcavator } from "../../internal/test/staging/placeExcavator";
import { placeReacher } from "../../internal/test/staging/placeReacher";
import { reacherTip } from "../../internal/test/staging/reacherTip";
import { turnedBy } from "../../internal/statement/turnedBy";
import { worldAt } from "../../internal/test/staging/worldAt";
import type { IAutoMovieMotionBase } from "../act/IAutoMovieMotionBase";
import type { IAutoMovieMotionStance } from "../act/IAutoMovieMotionStance";
import { AutoMovieMotionReach } from "./AutoMovieMotionReach";

let suiteCompiler: AutoMovieCompiler;
let averagePerson: IPlacedModel;
let averageRest: IPlayedActs;

function isPlain(data: unknown): boolean {
  if (Array.isArray(data)) return data.every(isPlain);
  if (typeof data === "number") return Number.isFinite(data);
  if (typeof data !== "object" || data === null) return data === null || typeof data === "string" || typeof data === "boolean";
  return Object.getPrototypeOf(data) === Object.prototype && Object.values(data).every(isPlain);
}

function playActs(props: {
  readonly bodies: readonly IAutoMovieStagingBody[];
  readonly declarations?: readonly IAutoMovieDeclaration[];
  readonly statements: readonly IAutoMovieStagingStatement[];
  readonly seconds?: number;
  readonly gravity?: number;
  readonly report?: NonNullable<IAutoMovieStaging["report"]>;
}): IPlayedActs {
  const { bodies, declarations = [], statements, seconds, gravity = STAGE_GRAVITY, report = [] } = props;
  assert.ok(isPlain(statements), "a builder returned something that is no plain data");
  const staging: IAutoMovieStaging = {
    type: "staging", id: "acts", tolerance: { distance: 0.001, angle: 0.5, time: 0.001 },
    gravity: { x: 0, y: -gravity, z: 0 }, clearance: null, ...(seconds === undefined ? {} : { end: { type: "instant", id: "close" } }), report, bodies,
    statements: [
      { type: "instant", id: STAGE_START.id, at: { type: "second", second: 0 } },
      ...(seconds === undefined ? [] : [{ type: "instant" as const, id: "close", at: { type: "second" as const, second: seconds } }]),
      ...statements,
    ],
  };
  const declared = suiteCompiler.staging.replace(declarations);
  if (!declared.success) assert.fail(JSON.stringify(declared));
  const compiled = suiteCompiler.staging.compile({ staging });
  if (compiled.value === null) assert.fail(JSON.stringify(compiled));
  assert.deepEqual(compiled.success ? [] : compiled.errors, []);
  const { motion, report: compiledReport }: { readonly motion: IAutoMovieStagedMotion; readonly report: IPlayedActs["report"] } = compiled.value;
  const player = AutoMovieKinematicsMotionPlaying.prepare({ motion });
  assert.ok(player.success);
  return {
    motion, report: compiledReport,
    frame: (id, part, second, side = "right") => {
      const index: number = motion.bodies.findIndex((body) => body.id === id);
      const rig = motion.bodies[index]?.rig;
      assert.ok(rig !== undefined, `no body ${id}`);
      const sample = player.value.read({ second, side }).bodies[index];
      assert.ok(sample?.type === "present", `${id} is absent at ${second}`);
      const on = rig.rig.sites?.find((site) => site.id === part)?.on;
      const link: number = part === null ? 0 : rig.links.findIndex((one) => one.id === (on?.id ?? part));
      assert.ok(link >= 0 && on?.type !== "loose", `${id} has no ${part}`);
      const [x = 0, y = 0, z = 0, qx = 0, qy = 0, qz = 0, qw = 1] = sample.frames.subarray(7 * link, 7 * link + 7);
      const pose = { position: { x, y, z }, rotation: { x: qx, y: qy, z: qz, w: qw } };
      return on === undefined ? pose : AutoMovieGeometryRigidTransform.prepareCompose(pose)(on.frame);
    },
    second: (name) => {
      const found = motion.instants.find(({ statement }) => statement.path.join("/") === name)?.second;
      assert.ok(typeof found === "number", `${name} has no second`);
      return found;
    },
    value: (id, joint, second, axis) => {
      const index: number = motion.bodies.findIndex((body) => body.id === id);
      const all = motion.bodies[index]?.rig.coordinates ?? [];
      const named = all.filter((coordinate) => coordinate.of === joint && (axis === undefined || coordinate.axis === axis));
      assert.equal(named.length, 1, `${id} has ${named.length} coordinates ${joint} ${axis ?? ""}`);
      const place: number = all.indexOf(named[0]!);
      const sample = player.value.read({ second }).bodies[index];
      assert.ok(sample?.type === "present", `${id} is absent at ${second}`);
      return sample.values[place] ?? assert.fail(joint);
    },
  };
}

function placePersonInSuite(person: keyof typeof STAGED_PEOPLE): IPlacedModel {
  const declaration: IAutoMovieHumanInput = { type: "human", id: "person", ...AutoMovieHumanParameters.fromRecord(STAGED_PEOPLE[person]) };
  const rig = suiteCompiler.model.product(declaration, { type: "rig" });
  if (!rig.success) assert.fail(JSON.stringify(rig));
  const heel = rig.value.ends?.find((end) => end.id === "leftHeel");
  assert.ok(heel !== undefined, `${person} has no heel`);
  const height: number = -heel.rest.position.y;
  return {
    declaration, height,
    body: { id: "person", rig: { type: "reference", target: "human", id: "person" }, start: { in: { type: "world" }, place: { position: { x: 0, y: height, z: 0 }, rotation: turnedBy("y", 0) }, values: [] } },
  };
}

function placeHorseInSuite(horse: "horse" | "cob"): IPlacedModel {
  const declaration: IAutoMovieModelDeclaration = AutoMovieArchetypeHorse.create({ ...HORSE_INPUTS[horse], id: "horse" }, 3);
  const entity = suiteCompiler.model.product(declaration, { type: "entity" });
  if (!entity.success) assert.fail(JSON.stringify(entity));
  const root = entity.value?.root.frame ?? { position: ORIGIN, rotation: turnedBy("y", 0) };
  return {
    declaration, height: root.position.y,
    body: { id: "horse", rig: { type: "reference", target: "model", id: "horse" }, start: { in: { type: "world" }, place: root } },
  };
}

const ground: IAutoMovieStagingBody = placeBox({ id: "ground", half: { x: 5, y: 0.5, z: 5 }, mass: null, at: { x: 0, y: -0.5, z: 0 } });

/** Metres within which an end meets its target and a foothold stays. */
const MET: number = 0.005;

/** What bears a person, by the ends of the rig. */
const SOLES = ["leftHeel", "leftToePads", "rightHeel", "rightToePads"] as const;
const HOOVES = ["leftFore", "rightFore", "leftHind", "rightHind"] as const;

function stays(body: string, ends: readonly string[]): Pick<IAutoMovieMotionStance, "bearings"> {
  return { bearings: ends.map((end) => ({ type: "stays" as const, end: onPart(body, end), on: onPart("ground", "top") })) };
}

/** Where the parts of a model are while it stands at rest. */
function resting({ body, declaration }: IPlacedModel): IPlayedActs {
  return playActs({ seconds: 0.1, gravity: 0, bodies: [body], declarations: [declaration], statements: [] });
}

/** A person at rest whose right palm, or left one, comes within one second to a place. */
function reaching(props: {
  readonly placed: IPlacedModel;
  readonly target: IAutoMovieVector3;
  readonly side?: "left" | "right";
  readonly stance?: Partial<IAutoMovieMotionStance>;
}): IPlayedActs {
  const { placed: { body, declaration }, target, side = "right", stance = {} } = props;
  return playActs({
    seconds: 1.2, bodies: [ground, body], declarations: [declaration],
    statements: [AutoMovieMotionReach.bring({
      id: "goes", from: STAGE_START, end: onPart(body.id, `${side}Palm`), target: worldAt(target), arrives: 1,
      stance: { ...UNSTATED, ...stays(body.id, SOLES), ...stance },
    })],
  });
}

/** Every joint of a body at a second, as a pose that an author writes down. */
function poseOf(played: IPlayedActs, body: string, second: number): readonly [IAutoMovieStagingValue, ...IAutoMovieStagingValue[]] {
  const values = played.motion.bodies.find((one) => one.id === body)?.rig.coordinates.map(({ of, axis }): IAutoMovieStagingValue =>
    ({ of, ...(axis === null ? {} : { axis }), value: played.value(body, of, second, axis) })) ?? [];
  const [first, ...others] = values;
  assert.ok(first !== undefined, `${body} has no joint`);
  return [first, ...others];
}

const based = (body: string, values: IAutoMovieMotionBase.IKey["values"], symmetry?: string): Pick<IAutoMovieMotionStance, "joints"> =>
  ({ joints: [{ body, ramp: 1, pace: { type: "eased" }, keys: [{ before: 0, values }], ...(symmetry === undefined ? {} : { symmetry }) }] });

/** A place before the right shoulder, as shares of the height of the hips. */
const before = (height: number): IAutoMovieVector3 => ({ x: -0.2 * height, y: 1.25 * height, z: 0.5 * height });

describe("One reach on bodies of every kind", (): void => {
  beforeAll((): void => {
    suiteCompiler = new AutoMovieCompiler();
    averagePerson = placePersonInSuite("m-average");
    averageRest = resting(averagePerson);
  });

  afterAll((): void => {
    suiteCompiler.close();
  });

  test.each(["f-small", "m-tall"] as const)("the palm of %s comes to a place before the shoulder", (person): void => {
    const placed: IPlacedModel = placePersonInSuite(person);
    const target: IAutoMovieVector3 = before(placed.height);
    const played = reaching({ placed, target });
    assertNear(distanceOf(played.frame("person", "rightPalm", 1).position, target), 0, "target", MET);
    for (const end of SOLES) {
      assertNear(distanceOf(played.frame("person", end, 1).position, played.frame("person", end, 0).position), 0, `${end} stays`, MET);
    }
    assertInRange(played, "person", 0, 1);
  });

  test.each(["horse", "cob"] as const)("the muzzle of a %s comes to a place below it", (horse): void => {
    const placed: IPlacedModel = placeHorseInSuite(horse);
    const rest: IAutoMovieVector3 = resting(placed).frame("horse", "muzzle", 0).position;
    // The way of a muzzle whose neck bends down by about 20 degrees.
    const target: IAutoMovieVector3 = { ...rest, y: rest.y - 0.15 * placed.height, z: rest.z - 0.04 * placed.height };
    const played = playActs({
      seconds: 1.7, bodies: [ground, placed.body], declarations: [placed.declaration],
      statements: [AutoMovieMotionReach.bring({
        id: "goes", from: STAGE_START, end: onPart("horse", "muzzle"), target: worldAt(target), arrives: 1.5,
        stance: { ...UNSTATED, ...stays("horse", HOOVES) },
      })],
    });
    assertNear(distanceOf(played.frame("horse", "muzzle", 1.5).position, target), 0, "target", MET);
    for (const end of HOOVES) {
      assertNear(distanceOf(played.frame("horse", end, 1.5).position, played.frame("horse", end, 0).position), 0, `${end} stays`, MET);
    }
    assertInRange(played, "horse", 0, 1.5);
  });

  test("the requested clock leaves room for the declared four hinge limits", (): void => {
    const start = { swing: 0, ...excavatorPose(6, 2, -40) };
    const end = { swing: 25, ...excavatorPose(7, 1, -60) };
    const { rig } = placeExcavator({ id: "arm", at: ORIGIN, start: [6, 2, -40] });
    assert.ok(rig.type === "rig");
    const step = AutoMovieKinematicsEasedStep.shape({ peak: 0.5, meets: { type: "product", product: 0 } });
    assert.ok(step.success);
    const { bends, thirds, greatest, done, share } = step.value;
    assert.equal(share, 1);
    assertNear(done, 1, "arrival at rest", 1e-12);
    const rising = thirds[0] * bends[0];
    const falling = rising + thirds[1] * (bends[1] - bends[0]);
    const steepest = Math.max(Math.abs(rising), Math.abs(falling));
    const limits = (["swing", "boom", "stick", "bucket"] as const).map((of) => {
      const joint = rig.joints?.find((one) => one.id === of);
      assert.ok(joint?.motion.type === "axes");
      const { speed, acceleration } = joint.motion.axes[0]!;
      assert.ok(speed !== undefined && acceleration !== undefined);
      const distance = Math.abs(end[of] - start[of]);
      const bySpeed = greatest * distance / speed;
      const byAcceleration = Math.sqrt(steepest * distance / acceleration);
      const shortest = distance <= speed * speed / acceleration
        ? 2 * Math.sqrt(distance / acceleration)
        : distance / speed + speed / acceleration;
      return { of, speed, acceleration, distance, bySpeed, byAcceleration, shortest };
    });
    const longest = Math.max(...limits.flatMap(({ bySpeed, byAcceleration }) => [bySpeed, byAcceleration]));
    assert.ok(longest <= 4, JSON.stringify({ greatest, steepest, limits, longest }));
  });

  test("a reachable four-hinge frame stays reachable across approach clocks and joint bases", (): void => {
    const lock = { type: "held", value: 0 } as const;
    const results = [];
    for (const swing of [25, -25]) {
      const name = swing > 0 ? "machine" : "arm";
      const target: IAutoMovieFrameOffset = {
        type: "offset", from: { type: "world" },
        by: AutoMovieGeometryRigidTransform.prepareCompose({ position: ORIGIN, rotation: turnedBy("y", swing) })({
          position: { x: 0, y: 1, z: 7 }, rotation: turnedBy("x", 60),
        }),
      };
      const expected = excavatorPose(7, 1, -60);
      const joints = [
        { of: "swing", value: swing },
        { of: "boom", value: expected.boom },
        { of: "stick", value: expected.stick },
        { of: "bucket", value: expected.bucket },
      ] as const;
      const body = placeExcavator({ id: name, at: ORIGIN, start: [6, 2, -40] });
      for (const arrives of [4, 8]) for (const control of ["pitch", "orientation", "base", "unpaced"] as const) {
        const group = AutoMovieMotionReach.bring({
          id: "goes", from: STAGE_START, end: onPart(name, "teeth"), target, arrives,
          hold: { turnX: lock, ...(control === "orientation" ? { turnY: lock, turnZ: lock } : {}) },
          stance: control === "base" ? { ...UNSTATED, ...based(name, joints) } : UNSTATED,
        });
        const omit = (one: IAutoMovieStagingStatement): IAutoMovieStagingStatement => {
          if (one.type === "group") return { ...one, statements: one.statements.map(omit) };
          if (one.type !== "goal" || one.aim.type !== "frame") return one;
          const { approach: _approach, ...rest } = one;
          return rest;
        };
        const played = playActs({
          seconds: arrives + 1, bodies: [body], statements: [control === "unpaced" ? omit(group) : group],
        });
        const at = played.second("goes/arrival");
        const gap = (second: number) => distanceOf(played.frame(name, "teeth", second).position, target.by.position);
        const missed = played.report.statements.flatMap(({ statement, answers }) =>
          answers.flatMap(({ part, outcome }) => outcome.type === "met" ? [] : [[
            statement.path.at(-1), part, outcome.type, "remains" in outcome ? outcome.remains.value : null,
          ]]));
        results.push({
          swing, arrives, control, at, miss: gap(arrives), atClock: gap(at), end: gap(arrives + 1),
          angles: joints.map(({ of, value }) => [of, played.value(name, of, arrives) - value] as const),
          missed, rounds: played.report.rounds.map(({ work, rounds }) => [work, rounds]),
        });
      }
    }
    assert.ok(results.every(({ arrives, at, miss, atClock, angles }) =>
      Math.abs(arrives - at) <= 0.001 && miss <= MET && atClock <= MET &&
      angles.every(([, error]) => Math.abs(error) <= 0.6)), JSON.stringify(results));
  });

  test("the teeth of an excavator come to a place with a pitch", (): void => {
    const [radius, height, pitch, swing] = [7, 1, -60, 25];
    const aside: number = (swing * Math.PI) / 180;
    const place: IAutoMovieVector3 = { x: radius * Math.sin(aside), y: height, z: radius * Math.cos(aside) };
    // Turned by the swing first and then lifted by the pitch, as the bucket is.
    const [about, across]: readonly [IAutoMovieQuaternion, IAutoMovieQuaternion] = [turnedBy("y", swing), turnedBy("x", -pitch)];
    const target: IAutoMovieFrameOffset = {
      type: "offset", from: { type: "world" },
      by: { position: place, rotation: { x: about.w * across.x, y: about.y * across.w, z: -about.y * across.x, w: about.w * across.w } },
    };
    const played = playActs({
      seconds: 5, bodies: [placeExcavator({ id: "machine", at: ORIGIN, start: [6, 2, -40] })],
      statements: [AutoMovieMotionReach.bring({
        id: "goes", from: STAGE_START, end: onPart("machine", "teeth"), target, hold: { turnX: { type: "held", value: 0 } }, arrives: 4, stance: UNSTATED,
      })],
    });
    assertNear(distanceOf(played.frame("machine", "teeth", 4).position, place), 0, "target", MET);
    // Four hinges and four conditions leave one pose, so the closed form gives every value.
    for (const [joint, value] of Object.entries({ swing, ...excavatorPose(radius, height, pitch) })) assertNear(played.value("machine", joint, 4), value, joint, 0.6);
  });

  test("a nearby target preserves a replayed posture with and without a separate approach", (): void => {
    const placed = averagePerson;
    const target = before(placed.height);
    const original = reaching({ placed, target });
    const values = poseOf(original, "person", 1);
    const initial = original.frame("person", null, 1);
    const readings = (["same", "beside", "unpaced"] as const).map((mode) => {
      const beside = { ...target, x: target.x - (mode === "same" ? 0 : 0.01) };
      const motion = AutoMovieMotionReach.bring({
        id: "goes", from: STAGE_START, end: onPart("person", "rightPalm"), target: worldAt(beside), arrives: 1,
        stance: { ...UNSTATED, ...stays("person", SOLES), ...based("person", values) },
      });
      const without = (one: IAutoMovieStagingStatement): IAutoMovieStagingStatement => {
        if (one.type === "group") return { ...one, statements: one.statements.map(without) };
        if (one.type !== "goal" || one.aim.type !== "frame") return one;
        const { approach: _approach, ...rest } = one;
        return rest;
      };
      const run = playActs({
        seconds: 1.2, bodies: [ground, placed.body], declarations: [placed.declaration],
        statements: [mode === "unpaced" ? without(motion) : motion], report: ["corrections"],
      });
      const changes = values.map(({ of, axis, value }) => {
        assert.ok(typeof value === "number");
        return { of, axis, change: Math.abs(run.value("person", of, 1, axis ?? null) - value) };
      }).sort((a, b) => b.change - a.change);
      const turns = run.report.corrections?.filter(({ coordinate }) =>
        coordinate?.of === changes[0]!.of && coordinate?.axis === changes[0]!.axis);
      return {
        mode, arrival: run.second("goes/arrival"), largest: changes.slice(0, 3),
        root: distanceOf(initial.position, run.frame("person", null, 1).position),
        palm: distanceOf(beside, run.frame("person", "rightPalm", 1).position),
        turns: turns?.map((one) => [one.interval, one.most.value, one.worst,
          one.for.map((reason) => reason.type === "statement" ? reason.statement.path.join("/") : reason.field)]),
        rounds: run.report.rounds.map(({ work, rounds }) => [work, rounds]),
      };
    });
    assert.ok(readings.every(({ palm, largest }) =>
      palm <= MET && largest[0]!.change <= 5), JSON.stringify(readings));
  });

  test("the original body frame and joints admit the same nearby reach", (): void => {
    const placed: IPlacedModel = averagePerson;
    const target: IAutoMovieVector3 = before(placed.height);
    const source: IPlayedActs = reaching({ placed, target });
    const joints = based("person", poseOf(source, "person", 1));
    const root: IAutoMovieFrameOffset = { type: "offset", from: { type: "world" }, by: source.frame("person", null, 1) };
    const results = (["position", "pose", "nearby"] as const).map((setting) => {
      const aim: IAutoMovieVector3 = { ...target, x: target.x - (setting === "nearby" ? 0.01 : 0) };
      const run: IPlayedActs = reaching({
        placed, target: aim,
        stance: {
          ...joints,
          root: {
            frame: onPart("person"), in: root, place: ORIGIN, spread: { distance: 0.001, angle: 0.5 },
            ...(setting === "position" ? {} : { leans: 0, facing: 0, tips: 0 }),
          },
        },
      });
      const changes = poseOf(source, "person", 1).map(({ of, axis, value }) => {
        assert.ok(typeof value === "number");
        return { of, axis, change: Math.abs(run.value("person", of, 1, axis ?? null) - value) };
      }).sort((a, b) => b.change - a.change);
      const slips = SOLES.map((part) => distanceOf(run.frame("person", part, 1).position, run.frame("person", part, 0).position));
      const missed = run.report.statements.flatMap(({ statement, answers }) => answers.flatMap(({ part, outcome }) =>
        outcome.type === "met" ? [] : [[statement.path.at(-1), part, outcome.type, "remains" in outcome ? outcome.remains.value : null]]));
      return {
        setting, slips, largest: changes.slice(0, 3),
        gap: distanceOf(run.frame("person", null, 1).position, root.by.position),
        palm: distanceOf(run.frame("person", "rightPalm", 1).position, aim),
        missed: missed.slice(0, 8), rounds: run.report.rounds.map(({ work, rounds }) => [work, rounds]),
      };
    });
    assert.ok(results.every(({ palm, gap, slips, largest }) =>
      palm <= MET && gap <= MET && slips.every((slip) => slip <= MET) && largest[0]!.change <= 5),
    JSON.stringify(results));
  });

  test("a solved pose is kept when the target moves", (): void => {
    const placed: IPlacedModel = averagePerson;
    const target: IAutoMovieVector3 = before(placed.height);
    const values = poseOf(reaching({ placed, target }), "person", 1);
    for (const centimetres of [1, 4, 10]) {
      const beside: IAutoMovieVector3 = { ...target, x: target.x - centimetres / 100 };
      const played = reaching({ placed, target: beside, stance: based("person", values) });
      assertNear(distanceOf(played.frame("person", "rightPalm", 1).position, beside), 0, `target ${centimetres} cm aside`, MET);
      // A swing of the arm by 1 cm turns a joint by 3 to 4 degrees where it is nearest.
      for (const { of, axis, value } of values) {
        assert.ok(typeof value === "number");
        assertNear(played.value("person", of, 1, axis ?? null), value, `${of} ${axis} at ${centimetres} cm`, 5 * centimetres);
      }
    }
  });

  test("a mirrored pose reaches on the other side alike", (): void => {
    const placed: IPlacedModel = averagePerson;
    const target: IAutoMovieVector3 = before(placed.height);
    const values = poseOf(reaching({ placed, target }), "person", 1);
    const right = reaching({ placed, target, stance: based("person", values) });
    const left = reaching({ placed, target: { ...target, x: -target.x }, side: "left", stance: based("person", values, "mirror") });
    for (const second of [0.3, 0.6, 1]) {
      assertNear(left.value("person", "leftLowerArm", second, "flexion"), right.value("person", "rightLowerArm", second, "flexion"), `elbow at ${second}`, 1);
      assertNear(left.value("person", "leftUpperArm", second, "x"), right.value("person", "rightUpperArm", second, "x"), `arm ahead at ${second}`, 1);
      assertNear(left.value("person", "leftUpperArm", second, "y"), -right.value("person", "rightUpperArm", second, "y"), `arm aside at ${second}`, 1);
    }
  });

  test("the target is met where the wish for the root cannot be", (): void => {
    const placed: IPlacedModel = averagePerson;
    const target: IAutoMovieVector3 = before(placed.height);
    // No leg is as long as this from a foot that stays below the hips.
    const away: number = -1.3 * placed.height;
    const played = reaching({
      placed, target,
      stance: { root: { frame: onPart("person"), in: { type: "world" }, place: { z: away }, spread: { distance: 0.01, angle: 1 } } },
    });
    assertNear(distanceOf(played.frame("person", "rightPalm", 1).position, target), 0, "target", MET);
    const answers = played.report.statements.find(({ statement }) => statement.path.at(-1) === "root")?.answers ?? [];
    const missed = answers.find(({ outcome }) => outcome.type === "nearest" || outcome.type === "impossible")?.outcome;
    assert.ok(missed?.type === "nearest" || missed?.type === "impossible", JSON.stringify(answers));
    assertNear(Math.abs(missed.remains.value), played.frame("person", null, 1).position.z - away, "metres that are told", 0.02);
  });

  test("equivalent foothold frames keep the same reach through the arrival", (): void => {
    const placed = averagePerson;
    const target = before(placed.height);
    const supports = SOLES.map((end) => {
      const rest = averageRest.frame("person", end, 0);
      const faced = AutoMovieGeometryRigidTransform.prepareCompose(rest)({
        position: ORIGIN, rotation: { x: 0, y: 0, z: 1, w: 0 },
      });
      const exact: IAutoMovieFrameOffset = { type: "offset", from: { type: "world" }, by: faced };
      return { end, exact, level: worldAt({ ...rest.position, y: 0 }) };
    });
    const kept = reaching({ placed, target });
    const results = (["exact", "level", "longer"] as const).map((mode) => {
      const stated = reaching({
        placed, target,
        stance: {
          bearings: supports.map(({ end, exact, level }) => ({
            type: "on", end: onPart("person", end), on: mode === "exact" ? exact : level,
            since: STAGE_START, until: mode === "longer" ? null : { type: "instant", id: "goes/end" },
          })),
        },
      });
      const samples = [0, 0.25, 0.5, 0.75, 1].map((second) => {
        const gap = (name: string | null) => distanceOf(
          kept.frame("person", name, second).position, stated.frame("person", name, second).position,
        );
        return { second, root: gap(null), palm: gap("rightPalm"), head: gap("head"), feet: SOLES.map(gap) };
      });
      const told = stated.report.statements.flatMap(({ assumed }) =>
        assumed.flatMap((one) => one.type === "bearing" ? one.ends : []));
      return { mode, samples, arrival: stated.second("goes/arrival"), told };
    });
    assert.ok(results.every(({ samples, told }) =>
      told.length === 0 && samples.every(({ root, palm, head, feet }) =>
        Math.max(root, palm, head, ...feet) <= MET)), JSON.stringify({
      start: supports.map(({ end, exact }) => [end, exact.by]),
      arrival: kept.second("goes/arrival"), results,
    }));
  });

  test("footholds that are only kept are told, and move nothing else", (): void => {
    const placed: IPlacedModel = averagePerson;
    const target: IAutoMovieVector3 = before(placed.height);
    const rest: IPlayedActs = averageRest;
    const kept = reaching({ placed, target });
    const stated = reaching({
      placed, target,
      stance: {
        bearings: SOLES.map((end) => {
          const { x, z } = rest.frame("person", end, 0).position;
          return { type: "on" as const, end: onPart("person", end), on: worldAt({ x, y: 0, z }), since: STAGE_START, until: null };
        }),
      },
    });
    for (const second of [0.25, 0.5, 0.75, 1]) {
      for (const part of [null, "rightPalm", "head"]) {
        assertNear(distanceOf(kept.frame("person", part, second).position, stated.frame("person", part, second).position), 0, `${part ?? "root"} at ${second}`, MET);
      }
    }
    const told = ({ report }: IPlayedActs): readonly string[] =>
      report.statements.flatMap(({ assumed }) => assumed.flatMap((one) => (one.type === "bearing" ? one.ends : [])));
    for (const end of ["leftHeel", "leftToes", "rightHeel", "rightToes"]) assert.ok(told(kept).includes(end), `${end} is not told`);
    assert.deepEqual(told(stated), []);
  });

  test("a common speed of carrier and target changes no joint", (): void => {
    const target: IAutoMovieVector3 = reacherTip(0.5, { turn: 25, lift: 30, bend: -70 });
    const arrivals = [0, 0.6].map((speed): IPlayedActs => {
      const arm: IAutoMovieStagingBody = placeReacher({ id: "arm", length: 0.5, at: ORIGIN });
      assert.ok(arm.start !== undefined);
      return playActs({
        seconds: 1.5, gravity: 0,
        bodies: [
          { ...arm, start: { ...arm.start, velocity: { linear: { x: 0, y: 0, z: speed } } } },
          placeBox({ id: "box", half: { x: 0.05, y: 0.05, z: 0.05 }, mass: 1, at: target, velocity: { x: 0, y: 0, z: speed } }),
        ],
        statements: [
          ...(speed === 0 ? [] : [{
            type: "path" as const, id: "rides", during: during(STAGE_START, null), pace: { type: "even" as const, ramp: 0 },
            course: {
              type: "points" as const, frame: onPart("arm"), in: { type: "world" as const }, points: [{ place: { x: 0, y: 0, z: 1.5 * speed } }],
              attitude: { type: "along" as const, axis: { x: 0, y: 0, z: 1 }, upright: { x: 0, y: 1, z: 0 } },
            },
          }]),
          AutoMovieMotionReach.bring({ id: "goes", from: STAGE_START, end: onPart("arm", "tip"), target: onPart("box", "middle"), arrives: 1, stays: null, stance: UNSTATED }),
        ],
      });
    });
    const [still, moving] = arrivals;
    assert.ok(still !== undefined && moving !== undefined);
    for (const second of [0.25, 0.5, 0.75, 1, 1.4]) {
      for (const joint of ["turn", "lift", "bend"]) assertNear(moving.value("arm", joint, second), still.value("arm", joint, second), `${joint} at ${second}`, 0.1);
    }
  });

  test("a comfort of the rig takes no wish of the author away", (): void => {
    const meant = { turn: 20, lift: 50, bend: -90 } as const;
    for (const dear of [1, 2]) {
      const arm: IAutoMovieStagingBody = placeReacher({ id: "arm", length: 0.5, at: ORIGIN });
      assert.ok(arm.rig.type === "rig");
      const played = playActs({
        seconds: 1.2,
        bodies: [{
          ...arm,
          rig: {
            ...arm.rig,
            joints: arm.rig.joints?.map((joint) => (joint.motion.type === "ball" ? joint : {
              ...joint,
              motion: { ...joint.motion, axes: joint.motion.axes.map((axis) => ({ ...axis, comfort: { type: "square" as const, below: joint.id === "lift" ? dear : 1, above: joint.id === "lift" ? dear : 1 } })) },
            })) ?? [],
          },
        }],
        statements: [AutoMovieMotionReach.bring({
          id: "goes", from: STAGE_START, end: onPart("arm", "tip"), target: worldAt(reacherTip(0.5, meant)), hold: { x: { type: "open" }, y: { type: "open" } }, arrives: 1,
          stance: {
            ...UNSTATED,
            free: (["turn", "lift"] as const).map((of) => ({
              type: "goal" as const, id: of, when: { type: "moment" as const, at: { type: "instant" as const, id: "goes/arrival" } },
              aim: { type: "measure" as const, measure: { type: "coordinate" as const, coordinate: { body: "arm", of } }, within: { least: meant[of] - 2, most: meant[of] + 2 }, tolerance: 0.5 },
            })),
          },
        })],
      });
      for (const joint of ["turn", "lift"] as const) assertNear(played.value("arm", joint, 1), meant[joint], `${joint} at a cost of ${dear}`, 2.51);
    }
  });
});
