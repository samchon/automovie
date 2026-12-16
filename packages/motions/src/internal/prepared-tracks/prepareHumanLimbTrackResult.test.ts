import { nclose, vclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";
import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreQuaternion,
  AutoMovieCoreRigidTransform,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieMotionHumanWork,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieSeededChainFit,
  IAutoMovieSkeletonPoseResolution,
  IAutoMovieVector3,
} from "@automovie/interface";

import { motionHumanBody } from "../test/human/motionHumanBody";
import { assertDeepClose } from "../test/motions/assertDeepClose";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { prepareProjectHumanLimb } from "../arm-pose-planning/prepareProjectHumanLimb";
import { prepareKeyProjection } from "./prepare-fit-human-limb-key/prepareKeyProjection";
import { prepareFitHumanLimb } from "../arm-pose-planning/prepareFitHumanLimb";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import { toHumanMotionError } from "../human-refusal-diagnostics/toHumanMotionError";
import { prepareReadPreparedScalar } from "../prepared-track-sampling/prepareReadPreparedScalar";
import { prepareReadPreparedLimbFrame } from "../prepared-track-sampling/prepareReadPreparedLimbFrame";
import { prepareWritePreparedLimb } from "../prepared-track-sampling/prepareWritePreparedLimb";
import { prepareFitHumanLimbKey } from "./prepareFitHumanLimbKey";
import { compileLimbTracks } from "../motion-compiler/contact/compileLimbTracks";
import { guardLimbOpening } from "../motion-compiler/contact/guardLimbOpening";
import type { IHumanLimbKey } from "./IHumanLimbKey";
import type { IHumanLimbTrackKeys } from "./IHumanLimbTrackKeys";
import { prepareHumanLimbTrackResult } from "./prepareHumanLimbTrackResult";

/** The average man's left hand at rest, and keys lifting and reaching it. */
interface IScene {
  body: IAutoMovieMotionHumanBody;
  pose: IAutoMoviePose;
  rest: IAutoMovieVector3;
  goal: (lift: number, reach: number) => IHumanLimbKey["goal"];
  keys: (props: Partial<IHumanLimbTrackKeys>) => IHumanLimbTrackKeys;
}

/** Build a world-space limb track from the body's resting wrist and elbow. */
function scene(): IScene {
  const body: IAutoMovieMotionHumanBody = motionHumanBody("m-average");
  const pose: IAutoMoviePose = prepareResolveHumanPosture(body)({
    root: { x: 0, y: body.measure.hipHeight, z: 0 },
    yaw: 0,
    pitch: 0,
    roll: 0,
    joints: {},
    limbs: {},
  }).pose;
  const bones: IAutoMovieResolvedBones = preparePoseBones(body, ["leftHand", "leftLowerArm"])(pose);
  const rest: IAutoMovieVector3 = bones[AutoMovieCoreBoneIndex.leftHand]!.worldPosition;
  const rotation: IAutoMovieQuaternion = bones[AutoMovieCoreBoneIndex.leftHand]!.worldRotation;
  const elbow: IAutoMovieVector3 = bones[AutoMovieCoreBoneIndex.leftLowerArm]!.worldPosition;
  function goal(lift: number, reach: number): IHumanLimbKey["goal"] {
    return {
      point: { x: rest.x, y: rest.y + lift, z: rest.z + reach },
      bend: { x: elbow.x + 0.1, y: elbow.y, z: elbow.z - 0.1 },
      rotation,
    };
  }
  function keys(props: Partial<IHumanLimbTrackKeys>): IHumanLimbTrackKeys {
    return {
      body,
      limb: "leftArm",
      start: 0,
      end: 1,
      command: "test",
      keys: [
        { type: "stop", time: 0, goal: goal(0.15, 0.2), pose },
        { type: "stop", time: 1, goal: goal(0.25, 0.3), pose },
      ],
      ...props,
    };
  }
  return { body, pose, rest, goal, keys };
}

/** A refused track has no playable curve. */
function refusal(props: IHumanLimbTrackKeys): IAutoMovieMotionError {
  const result: ReturnType<typeof prepareHumanLimbTrackResult> = prepareHumanLimbTrackResult(props);
  assert.equal(result.success, false);
  assert.equal(result.value, null);
  assert.equal(result.errors.length, 1);
  const error: IAutoMovieMotionError = result.errors[0]!;
  assert.equal(error.path, error.axis);
  assert.equal(error.severity, "error");
  assert.ok(error.fix.length > 0);
  return error;
}

test("an already placed sequence builds its curves without opening the rig again", () => {
  const { body, keys }: IScene = scene();
  let openings: number = 0;
  const view: IAutoMovieMotionHumanBody = {
    ...body,
    get chains(): IAutoMovieMotionHumanBody["chains"] {
      ++openings;
      return body.chains;
    },
  };
  const track = requireMotionValue(prepareHumanLimbTrackResult(keys({
    body: view,
    keys: keys({}).keys.map((key, i): IHumanLimbKey => ({
      ...key,
      fitted: { swivel: 10 * i, twist: 5 },
    })),
  })));
  assert.equal(openings, 0);
  assert.ok(nclose(prepareReadPreparedScalar(track.swivel)(1), Math.PI / 18, 1e-12));
  assert.ok(nclose(prepareReadPreparedScalar(track.twist)(0.5), Math.PI / 36, 1e-12));
});

test("checks angular precision in the stored radian basis", (): void => {
  const { keys }: IScene = scene();
  function placed(end: number): IHumanLimbTrackKeys {
    const key: IHumanLimbKey = keys({}).keys[0]!;
    return keys({
      end,
      keys: [
        { ...key, time: 0, fitted: { swivel: 0, twist: 0 } },
        { ...key, time: end, fitted: { swivel: 1, twist: 0 } },
      ],
    });
  }
  // The fifth degree coefficient is three times the smallest subnormal,
  // but converting that coefficient to radians would erase it entirely.
  assert.equal(refusal(placed(2 ** 215)).axis, "keys");
  // With a short interval, multiplying by pi before division would overflow.
  const end: number = 2 ** -204;
  const track: IAutoMovieMotionHumanPreparedLimb = requireMotionValue(prepareHumanLimbTrackResult(placed(end)));
  assert.ok(track.rotation.coefficients.every(Number.isFinite));
  const read: (time: number) => number = prepareReadPreparedScalar(track.swivel);
  assert.ok(nclose(read(end / 2), Math.PI / 360, 1e-15));
  assert.ok(nclose(read(end), Math.PI / 180, 1e-15));
});

test("a rolling wrist keeps the material socket fixed after approach", () => {
  const { keys, pose, goal }: IScene = scene();
  const pivot = { x: 0.1, y: 0, z: 0 };
  const track = requireMotionValue(prepareHumanLimbTrackResult(keys({
    pivot,
    keys: [-0.2, -0.1, 0.1].map((x, i): IHumanLimbKey => ({
      type: "stop",
      time: i / 2,
      pose,
      fitted: { swivel: 0, twist: 0 },
      goal: {
        ...goal(0, 0),
        point: { x, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: i === 2 ? 1 : 0, w: i === 2 ? 0 : 1 },
      },
    })),
  })));
  const read = prepareReadPreparedLimbFrame(track);
  assert.ok(nclose(read(0).position.x, -0.2, 1e-12));
  for (const t of [0.5, 0.75, 1, 0.75, 0.5]) {
    const point = AutoMovieCoreRigidTransform.preparePoint(read(t))(pivot);
    assert.ok(nclose(Math.hypot(point.x, point.y, point.z), 0, 1e-12));
  }
});

test("the first biased palm turn pivots about the off-axis contact", () => {
  const { body, pose, goal }: IScene = scene();
  const project = prepareProjectHumanLimb(body, "leftArm");
  const request = goal(0.15, 0.2);
  const read = preparePoseBones(body, ["leftHand"]);
  const hand = (shown: IAutoMoviePose): IAutoMovieResolvedBone =>
    read(shown)[AutoMovieCoreBoneIndex.leftHand]!;
  const base = hand(project(pose, request, []).pose);
  const contact = { x: 0.02, y: 0, z: 0 };
  const normal = { x: 0, y: 0, z: 1 };
  function site(bone: IAutoMovieResolvedBone): IAutoMovieVector3 {
    return AutoMovieCoreVector3.add(
      bone.worldPosition,
      AutoMovieCoreQuaternion.rotateVector(bone.worldRotation, contact),
    );
  }
  const expected = site(base);
  // Undo a quarter turn about the site. Applying the bias should recover
  // the original reachable wrist, including its translation.
  const rotation = AutoMovieCoreQuaternion.multiply(
    base.worldRotation,
    AutoMovieCoreQuaternion.prepareAxisAngle(normal)(-90),
  );
  const result = project(pose, {
    ...request,
    rotation,
    point: AutoMovieCoreVector3.subtract(
      expected,
      AutoMovieCoreQuaternion.rotateVector(rotation, contact),
    ),
    contact,
    freedom: { type: "slab", normal, turn: { from: -90, to: 90 }, bias: 90 },
  }, []);
  const actual = hand(result.pose);
  assert.ok(AutoMovieCoreVector3.distance(actual.worldPosition, base.worldPosition) <=
    AutoMovieCoreFilmTolerance.REFINEMENT);
  assert.ok(AutoMovieCoreVector3.distance(site(actual), expected) <=
    AutoMovieCoreFilmTolerance.REFINEMENT);
});

test("only identical projections share a hold and a return to the entry", (): void => {
  const { body, pose, goal }: IScene = scene();
  const project: ReturnType<typeof prepareProjectHumanLimb> = prepareProjectHumanLimb(body, "leftArm");
  let solves: number = 0;
  const read: typeof project = prepareKeyProjection((...input: Parameters<typeof project>): IAutoMovieSeededChainFit => {
    ++solves;
    return project(...input);
  });
  const opening: IAutoMovieSeededChainFit = read(pose, goal(0.15, 0.2), []);
  const hold: IAutoMovieSeededChainFit = read(pose, goal(0.25, 0.3), []);
  for (let i: number = 0; i < 2; ++i) {
    assert.equal(read(pose, goal(0.15, 0.2), []), opening);
    assert.equal(read(pose, goal(0.25, 0.3), []), hold);
  }
  assert.equal(solves, 2);
  assert.equal(read({ ...pose }, goal(0.25, 0.3), []), hold);
  assert.equal(read(pose, goal(0.15, 0.2), []), opening);
  assert.equal(solves, 2);
  const changed: IHumanLimbKey["goal"] = goal(0.15, 0.2);
  read(pose, { ...changed, bend: { ...changed.bend, z: changed.bend.z + 0.01 } }, []);
  read(pose, goal(0.15, 0.2), ["right"]);
  assert.equal(solves, 4);
});

test("distinct endpoints cost at most two point comparisons per key and no rejected pose traversal", (): void => {
  const { pose }: IScene = scene();
  // Keep the measured boundary below the fit. Admission and FK legitimately
  // need joints, but a point mismatch alone decides the projection lookup.
  for (const size of [16, 512]) {
    let solves: number = 0;
    let coordinates: number = 0;
    const project: ReturnType<typeof prepareKeyProjection> = prepareKeyProjection(
      (input: IAutoMoviePose): IAutoMovieSeededChainFit => {
        ++solves;
        return { pose: input, seed: null };
      },
    );
    for (let index: number = 0; index < size; ++index) {
      const base: IAutoMoviePose = {
        ...pose,
        get joints(): IAutoMoviePose["joints"] { throw new Error("traversed a rejected pose"); },
      };
      const goal: IAutoMovieHumanLimbGoal = {
        point: {
          get x(): number { ++coordinates; return index / size; },
          y: 1,
          z: 0,
        },
        get bend(): IAutoMovieVector3 { throw new Error("traversed a rejected goal"); },
      };
      project(base, goal, []);
    }
    assert.equal(solves, size);
    // Each comparison reads one x coordinate on each side. The opening
    // has no predecessor and the second key has only one.
    assert.ok(coordinates <= 2 * (2 * size - 3), `${coordinates} point reads for ${size} keys`);
  }
});

/** Numeric parity includes signed zero and the presence of optional fields. */
function assertExactReading(actual: unknown, expected: unknown): void {
  assertDeepClose(actual, expected, "limb reading", 0);
  function signs(a: unknown, b: unknown): void {
    if (b === 0) assert.ok(Object.is(a, b));
    if (b === null || typeof b !== "object") return;
    const record: Record<string, unknown> = a as Record<string, unknown>;
    assert.deepEqual(Object.keys(record).sort(), Object.keys(b).sort());
    for (const [key, value] of Object.entries(b)) signs(record[key], value);
  }
  signs(actual, expected);
}

test("compiled alternatives share only the owned base and re-fit each changed bend", (): void => {
  const { body, goal, keys }: IScene = scene();
  const [alone, beside]: typeof body.reads.rightArm = body.reads.rightArm;
  let reads: number = 0;
  const rig: IAutoMovieMotionHumanBody = {
    ...body,
    reads: {
      ...body.reads,
      rightArm: [{
        ...alone,
        demand: {
          ...alone.demand,
          map(source: IAutoMoviePose): IAutoMovieResolvedBones {
            ++reads;
            return alone.demand.map(source);
          },
        },
      }, beside],
    },
  };
  const compiled: ReturnType<typeof compileLimbTracks> = compileLimbTracks(rig);
  const standing: IAutoMovieMotionHumanPosture = {
    root: { x: 0, y: body.measure.hipHeight, z: 0 },
    yaw: 0, pitch: 0, roll: 0, joints: {}, limbs: {},
  };
  const pose: IAutoMoviePose = compiled.pose(standing);
  const events: string[] = [];
  function trial(base: IAutoMoviePose, turn: number): number {
    // Place the grip on the median plane, 0.1 m below shoulder height
    // and 0.46 m forward. Only an inward hint permits the elbow to
    // cross that plane. Reusing the old clearance changes the wrist.
    const shoulder: IAutoMovieVector3 =
      preparePoseBones(body, ["leftUpperArm"])(pose)[AutoMovieCoreBoneIndex.leftUpperArm]!.worldPosition;
    const target: IHumanLimbKey["goal"] = {
      ...goal(0.15, 0.2),
      point: { x: 0, y: shoulder.y - 0.1, z: 0.46 },
    };
    const track: IHumanLimbTrackKeys = keys({
      keys: [0, 1].map((time: number): IHumanLimbKey => ({
        type: "stop", time, pose: base, retainFittedWrist: true,
        goal: {
          ...target,
          bend: { ...target.bend, x: turn },
          contact: { x: 0.05, y: 0, z: 0.05 },
          freedom: { type: "cylinder", axis: { x: 1, y: 0, z: 0 } },
        },
      })),
    });
    const expected: ReturnType<typeof prepareHumanLimbTrackResult> = prepareHumanLimbTrackResult(track);
    assert.ok(expected.success);
    events.length = 0;
    assertExactReading(compiled.fit({
      ...track, body: rig,
      work: (event: IAutoMovieMotionHumanWork): void => { events.push(event.operation); },
    }), expected);
    assert.deepEqual(events, ["fitHumanLimb", "fitHumanLimb"]);
    return expected.value.position.coefficients[0]!;
  }
  // A left arm uses the mirrored right-hand demand. Each new base needs
  // one such read, independent of its grip alternatives and roll trials.
  const outward: number = trial(pose, 1);
  assert.equal(reads, 1);
  const inward: number = trial(pose, -1);
  assert.ok(!nclose(outward, inward, 0));
  assert.ok(nclose(trial(pose, 1), outward, 0));
  assert.equal(reads, 1);
  const next: IAutoMoviePose = compiled.pose(standing);
  trial(next, 1);
  assert.equal(reads, 2);
  // A caller editing the same issued object revokes its old geometry.
  next.joints.push(body.projection.values("spine", 3, 0, 0));
  trial(next, 1);
  assert.equal(reads, 3);
  // The approach borrows its opening pose. Even the same object may
  // supply a different posture on the following trial.
  const entry: IAutoMoviePose = { ...pose, joints: [...pose.joints] };
  trial(entry, 1);
  entry.joints.push(body.projection.values("spine", 3, 0, 0));
  trial(entry, 1);
  assert.equal(reads, 5);

  // A live attachment or obstacle set needs its own source. The following
  // ordinary fit must still match the original frame and its own hint.
  for (const extra of [
    { clear: [] }, { clearExternal: [] }, { clearance: 0.02 }, { rests: [] }, { on: "hips" },
  ] satisfies Partial<IAutoMovieHumanLimbGoal>[]) {
    const track: IHumanLimbTrackKeys = keys({
      keys: [0, 1].map((time: number): IHumanLimbKey => ({
        time, type: "stop", pose, goal: { ...goal(0.15, 0.2), ...extra },
      })),
    });
    const fresh: ReturnType<typeof prepareHumanLimbTrackResult> = prepareHumanLimbTrackResult(track);
    assertExactReading(compiled.fit({ ...track, body: rig }), fresh);
    assert.ok(nclose(trial(pose, 1), outward, 0));
  }
  assert.equal(reads, 10);
});

test("compiled tracks share rig setup but admit each borrowed pose", (): void => {
  const { body, pose, keys, goal }: IScene = scene();
  let demands: number = 0;
  let admissions: number = 0;
  const rig: IAutoMovieMotionHumanBody = {
    ...body,
    poseResolution: {
      ...body.poseResolution,
      prepareBones: (names: readonly AutoMovieHumanoidBone[]): IAutoMovieSkeletonPoseResolution.IBoneDemand => {
        const demand: IAutoMovieSkeletonPoseResolution.IBoneDemand = body.poseResolution.prepareBones(names);
        // The empty demand admits the source pose before the limb solve.
        if (names.length !== 0) return demand;
        ++demands;
        return {
          ...demand,
          map: (source: IAutoMoviePose): IAutoMovieResolvedBones => {
            ++admissions;
            return demand.map(source);
          },
        };
      },
    },
  };
  const compiled: ReturnType<typeof compileLimbTracks> = compileLimbTracks(rig);
  const work: string[] = [];
  function trial(lift: number, refine: boolean): void {
    const track: IHumanLimbTrackKeys = keys({
      keys: [0, 1].map((time: number): IHumanLimbKey => ({
        time, pose, type: "stop", retainFittedWrist: true,
        ...(refine ? { refineContact: true } : {}),
        goal: { ...goal(lift, 0.2), contact: { x: 0.05, y: 0, z: 0.05 } },
      })),
    });
    const fresh: ReturnType<typeof prepareHumanLimbTrackResult> = prepareHumanLimbTrackResult(track);
    assert.ok(fresh.success);
    work.length = 0;
    const result: ReturnType<typeof prepareHumanLimbTrackResult> = compiled.fit({
      ...track, body: rig,
      work: (event: IAutoMovieMotionHumanWork): void => { work.push(event.operation); },
    });
    assertExactReading(result, fresh);
  }
  // A hold shares one projection across its two keys, never across trials.
  // A wrist at the target also needs no contact refinement setup.
  for (const [index, lift] of [0.15, 0.15, 0.1, 0.15].entries()) {
    trial(lift, index === 3);
    assert.equal(demands, 1);
    assert.equal(admissions, index + 1);
    assert.deepEqual(work, ["fitHumanLimb", "fitHumanLimb"]);
  }
  // An unreachable material point forces the correction on both keys.
  // Its seed reader prepares a separate admission once for this track.
  trial(3, true);
  assert.equal(demands, 2);
  assert.deepEqual(work, [
    "fitHumanLimb", "prepareFitHumanLimbKeyContact",
    "fitHumanLimb", "prepareFitHumanLimbKeyContact",
  ]);
  const rejected: IHumanLimbTrackKeys = keys({
    body: rig,
    keys: [0, 1].map((time: number): IHumanLimbKey => ({
      time, pose, type: "stop", goal: { ...goal(3, 0.2), reach: "exact" },
    })),
  });
  const failed: ReturnType<typeof prepareHumanLimbTrackResult> =
    compiled.fit(rejected);
  assert.ok(!failed.success && failed.errors[0]!.kind === "reach");
  assertExactReading(failed, prepareHumanLimbTrackResult({ ...rejected, body }));
  trial(0.15, false);
  assert.equal(demands, 2);
});

test("a preparation retains the opening and only the latest distinct endpoint", (): void => {
  const { pose, goal }: IScene = scene();
  const endpoints: Record<string, IHumanLimbKey["goal"]> = {
    A: goal(0.15, 0.2), B: goal(0.25, 0.3), C: goal(0.18, 0.24),
  };
  function check(sequence: string, expected: string): void {
    const calls: number[] = [];
    const read: ReturnType<typeof prepareKeyProjection> = prepareKeyProjection(
      (base: IAutoMoviePose, target: IAutoMovieHumanLimbGoal): IAutoMovieSeededChainFit => {
        calls.push(target.point.y);
        return { pose: base, seed: null };
      },
    );
    for (const name of sequence)
      read({ ...pose, joints: [...pose.joints] }, { ...endpoints[name]! }, []);
    assertExactReading(calls, Array.from(expected, (name: string): number => endpoints[name]!.point.y));
  }
  check("A".repeat(64), "A");
  check("AB".repeat(64), "AB");
  check("ABBA", "AB");
  check("ABCCA", "ABC");
  check("ABCCAB", "ABCB");
  const a: IHumanLimbKey["goal"] = endpoints["A"]!;
  endpoints["A"] = { ...a, point: { ...a.point, y: 0 } };
  endpoints["B"] = { ...a, point: { ...a.point, y: -0 } };
  check("ABABAB", "AB");
});

test("a different pose, pole or placed side misses and live inputs always bypass", (): void => {
  const { body, pose, goal }: IScene = scene();
  const project: ReturnType<typeof prepareProjectHumanLimb> = prepareProjectHumanLimb(body, "leftArm", "key");
  type Input = Parameters<typeof project>;
  let calls: number = 0;
  const read: typeof project = prepareKeyProjection((...args: Input): IAutoMovieSeededChainFit => {
    ++calls;
    return project(...args);
  });
  const a: IHumanLimbKey["goal"] = goal(0.15, 0.2);
  const first: IAutoMovieSeededChainFit = read(pose, a, []);
  assert.ok(first.seed !== null);
  const changed: IAutoMoviePose = {
    ...pose,
    joints: [
      ...pose.joints.filter((joint: IAutoMoviePose["joints"][number]): boolean => joint.bone !== "leftHand"),
      body.projection.values("leftHand", 1, 0, 0),
    ],
  };
  const family: IHumanLimbKey["goal"] = {
    ...a,
    family: { key: "choice", owner: {}, axes: [], at: (): typeof a => a },
  };
  function compare(args: Input, expected: number): void {
    assertExactReading(read(...args), project(...args));
    assert.equal(calls, expected);
  }
  compare([{ ...pose }, goal(0.15, 0.2), []], 1);
  compare([changed, a, []], 2);
  compare([pose, { ...a, bend: { ...a.bend, z: a.bend.z + 0.01 } }, []], 3);
  compare([pose, a, ["right"]], 4);
  const bypass: Input[] = [
    [pose, a, [], undefined, { ...first.seed, tolerance: 0.01 }],
    [pose, a, [], { x: 1, y: 1, z: 0 }],
    [pose, family, []],
  ];
  for (const [index, args] of bypass.entries()) {
    const direct: IAutoMovieSeededChainFit = project(...args);
    assertExactReading(read(...args), direct);
    assertExactReading(read(...args), direct);
    assert.equal(calls, 6 + index * 2);
  }
  compare([pose, a, []], 10);
  compare([pose, a, ["right"]], 10);
});

test("alternating fits retain the key clock, work reports and shuffled joint samples", (): void => {
  const { body, keys }: IScene = scene();
  const base: IHumanLimbTrackKeys = keys({});
  const sequence: IHumanLimbKey[] = Array.from({ length: 6 }, (_: unknown, i: number): IHumanLimbKey => ({
    ...base.keys[i % 2]!,
    type: i === 2 || i === 3 ? "pass" : "stop",
    time: i,
  }));
  const work: IAutoMovieMotionHumanWork[] = [];
  const props: IHumanLimbTrackKeys = keys({
    end: 5, keys: sequence,
    work: (item: IAutoMovieMotionHumanWork): void => { work.push(item); },
  });
  const result: ReturnType<typeof prepareHumanLimbTrackResult> = prepareHumanLimbTrackResult(props);
  const actual: IAutoMovieMotionHumanPreparedLimb = requireMotionValue(result);
  assert.deepEqual(work, sequence.map((): IAutoMovieMotionHumanWork =>
    ({ kind: "fit", operation: "fitHumanLimb", command: "test" })));
  assertExactReading(actual.position.times, [0, 1, 2, 3, 4, 5]);
  // A single pending key uses the projector directly. Fit each key in
  // isolation before assembling the independent curve reference.
  const reference: IHumanLimbKey[] = sequence.map((key: IHumanLimbKey, i: number): IHumanLimbKey => ({
    ...key,
    fitted: requireMotionValue(prepareFitHumanLimbKey(base, [key])(key, i)),
  }));
  const isolated: ReturnType<typeof prepareHumanLimbTrackResult> =
    prepareHumanLimbTrackResult(keys({ end: 5, keys: reference }));
  const expected: IAutoMovieMotionHumanPreparedLimb = requireMotionValue(isolated);
  assertExactReading(result.warnings, isolated.warnings);
  assertExactReading(actual, expected);
  function sample(track: IAutoMovieMotionHumanPreparedLimb): (t: number) => IAutoMovieMotionHumanPosture {
    const write: ReturnType<typeof prepareWritePreparedLimb> = prepareWritePreparedLimb(body, track);
    return (t: number): IAutoMovieMotionHumanPosture => {
      const posture: IAutoMovieMotionHumanPosture = {
        root: { x: 0, y: body.measure.hipHeight, z: 0 },
        yaw: 0, pitch: 0, roll: 0, joints: {}, limbs: {},
      };
      write(t, [], posture);
      return posture;
    };
  }
  const read: ReturnType<typeof sample> = sample(actual);
  const control: ReturnType<typeof sample> = sample(expected);
  const ordered: IAutoMovieMotionHumanPosture[] = Array.from(
    { length: 11 }, (_: unknown, i: number): IAutoMovieMotionHumanPosture => control(i / 2),
  );
  for (const i of [10, 0, 7, 1, 9, 2, 5, 8, 4, 6, 3, 7, 0])
    assertExactReading(read(i / 2), ordered[i]);
  const last: IHumanLimbKey = sequence[5]!;
  const declined: IAutoMovieMotionError = refusal(keys({
    end: 5,
    keys: [...sequence.slice(0, 5), {
      ...last,
      goal: { ...last.goal, reach: "exact", point: { ...last.goal.point, z: 10 } },
    }],
  }));
  assert.equal(declined.axis, "keys[5].leftArm.point");
  const warnings: IAutoMovieMotionError[] = [1, 4].map((time: number): IAutoMovieMotionError => ({
    ...toHumanMotionError({
      kind: "reach", axis: "goal", value: time,
      reason: "the hand is at its limit", fix: "bring the goal closer",
    }, time),
    severity: "warning",
  }));
  const observed: ReturnType<typeof prepareHumanLimbTrackResult> =
    prepareHumanLimbTrackResult(keys({
      end: 5, keys: sequence,
      positionResult: (): ReturnType<NonNullable<IHumanLimbTrackKeys["positionResult"]>> =>
        ({ success: true, value: expected.position, warnings }),
    }));
  assert.equal(observed.success, true);
  assertExactReading(observed.warnings?.map((warning: IAutoMovieMotionError): number | undefined =>
    warning.location?.filmTime), [1, 4]);
});

test("a shared approach reuses only the unchanged entry and fits each grip in order", (): void => {
  const { body, keys, pose, goal }: IScene = scene();
  const frame: NonNullable<IHumanLimbKey["frame"]> = {
    position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  const start: IHumanLimbKey = {
    time: 0, type: "stop", frame, pose, goal: { ...goal(0.15, 0.2), reach: "exact" },
  };
  const end: IHumanLimbKey = {
    time: 1, type: "stop", frame, pose, goal: { ...goal(0.25, 0.3), reach: "exact" },
  };
  const compiled: ReturnType<typeof compileLimbTracks> = compileLimbTracks(body);
  const warnings: IAutoMovieMotionError[] = [0.25, 0.75].map((time: number): IAutoMovieMotionError => ({
    ...toHumanMotionError({
      kind: "reach", axis: "goal", value: time,
      reason: "the hand is at its limit", fix: "bring the goal closer",
    }, time),
    severity: "warning",
  }));
  const path: IAutoMovieMotionHumanPreparedCurve = requireMotionValue(
    prepareHumanLimbTrackResult(keys({ keys: [start, end], input: "tool" })),
  ).position;
  function compare(expectedFits: number, options: Partial<IHumanLimbTrackKeys> = {}): void {
    let fits: number = 0;
    const props: IHumanLimbTrackKeys = keys({
      keys: [start, end], input: "tool",
      positionResult: (): ReturnType<NonNullable<IHumanLimbTrackKeys["positionResult"]>> =>
        ({ success: true, value: path, warnings }),
      ...options,
    });
    const expected: ReturnType<typeof prepareHumanLimbTrackResult> = prepareHumanLimbTrackResult(props);
    const actual: typeof expected = compiled.fit({
      ...props,
      work: (item: IAutoMovieMotionHumanWork): void => {
        if (item.kind === "fit" && item.operation === "fitHumanLimb") ++fits;
      },
    });
    assertExactReading(actual, expected);
    assert.equal(fits, expectedFits);
  }
  compare(2);
  compare(1);
  // A refused grip still gets its own second key and prefix.
  compare(1, { keys: [start, { ...end, goal: { ...end.goal, point: { x: 10, y: 0, z: 0 } } }] });
  compare(1);
  compare(2, { input: "other" });
  compare(2, { body: { ...body } });
  compare(2, { keys: [{ ...start }, end] });
  frame.position.x = -0;
  compare(2);
  frame.position.x = 0;
  pose.joints.push(body.projection.values("leftHand", 1, 0, 0));
  compare(2);
  pose.joints.pop();
  const original: number = start.goal.point.z;
  start.goal.point.z = 10;
  compare(1);
  start.goal.point.z = original;
  compare(1);
});

test("the entry guard bypasses live goals without observing a getter", (): void => {
  const { pose, goal }: IScene = scene();
  const requested: IHumanLimbKey["goal"] = goal(0.15, 0.2);
  const key: IHumanLimbKey = {
    time: 0, type: "stop", pose, goal: { ...requested, reach: "exact" },
    frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  };
  const unchanged: (() => boolean) | undefined = guardLimbOpening(key);
  assert.ok(unchanged !== undefined);
  assert.ok(unchanged());
  key.goal.family = { key: "live", owner: {}, axes: [], at: (): typeof requested => requested };
  assert.equal(unchanged(), false);
  assert.equal(guardLimbOpening(key), undefined);
  const live: IHumanLimbKey = {
    ...key, goal: { ...requested, reach: "exact", get point(): IAutoMovieVector3 {
      throw new Error("guard called a live getter");
    } },
  };
  assert.equal(guardLimbOpening(live), undefined);
});

test("fits each key once and places the hand through the literal goals", () => {
  const { rest, keys }: IScene = scene();
  const works: IAutoMovieMotionHumanWork[] = [];
  const track: IAutoMovieMotionHumanPreparedLimb = requireMotionValue(prepareHumanLimbTrackResult(
    keys({ work: (work: IAutoMovieMotionHumanWork): void => void works.push(work) }),
  ));
  assert.equal(works.length, 2);
  assert.equal(track.limb, "leftArm");
  assert.equal("wrist" in track, false);
  const c: readonly number[] = track.position.coefficients;
  assert.ok(nclose(c[0]!, rest.x, 1e-12));
  assert.ok(nclose(c[6]!, rest.y + 0.15, 1e-12));
  assert.ok(nclose(c[12]!, rest.z + 0.2, 1e-12));
  // The segment's coefficients sum to its end on the unit interval.
  function sum(from: number): number {
    return c.slice(from, from + 6).reduce((total: number, v: number): number => total + v, 0);
  }
  assert.ok(nclose(sum(6), rest.y + 0.25, 1e-9));
  assert.ok(nclose(sum(12), rest.z + 0.3, 1e-9));
});

test("starts the swivel at the first key's own fit, in radians", () => {
  const { body, pose, goal, keys }: IScene = scene();
  const track: IAutoMovieMotionHumanPreparedLimb = requireMotionValue(prepareHumanLimbTrackResult(keys({})));
  const direct: IAutoMovieSeededChainFit = requireMotionValue(prepareFitHumanLimb(body, "leftArm")(
    pose,
    goal(0.15, 0.2),
    [],
  ));
  assert.ok(nclose(track.swivel.coefficients[0]!, (direct.seed!.swivel * Math.PI) / 180, 1e-9));
});

test("an exact displayed leg needs one fit and keeps the knee in the ankle frame", (): void => {
  const { body }: IScene = scene();
  const pose: IAutoMoviePose = prepareResolveHumanPosture(body)({
    root: { x: 0, y: body.measure.hipHeight, z: 0 },
    yaw: 0, pitch: 0, roll: 0, joints: { rightLowerLeg: [8, 0, 0] }, limbs: {},
  }).pose;
  const bones: IAutoMovieResolvedBones = body.poseResolution.resolveMap(pose);
  const foot: IAutoMovieResolvedBone = bones[AutoMovieCoreBoneIndex.rightFoot]!;
  const knee: IAutoMovieResolvedBone = bones[AutoMovieCoreBoneIndex.rightLowerLeg]!;
  for (const reversed of [false, true]) {
    const work: IAutoMovieMotionHumanWork[] = [];
    let frameReadsAfterFit: number = 0;
    function local(point: IAutoMovieVector3): IAutoMovieVector3 {
      return reversed
        ? { x: 0.5 - point.x, y: point.y, z: -0.25 - point.z }
        : { x: point.x - 0.5, y: point.y, z: point.z + 0.25 };
    }
    const key: IHumanLimbKey = {
      type: "stop", time: 0, pose, freeAnkle: true, shinShare: 0.5,
      frame: {
        position: { x: 0.5, y: 0, z: -0.25 },
        get rotation(): IAutoMovieQuaternion {
          if (work.length !== 0) ++frameReadsAfterFit;
          return reversed ? { x: 0, y: 1, z: 0, w: 0 } : { x: 0, y: 0, z: 0, w: 1 };
        },
      },
      goal: {
        bend: local(knee.worldPosition), point: local(foot.worldPosition),
        rotation: foot.worldRotation, bendPlaced: true,
      },
    };
    const fitted: NonNullable<IHumanLimbKey["fitted"]> = requireMotionValue(prepareFitHumanLimbKey({
      body, limb: "rightLeg", input: "shifted", command: "translated leg",
      work: (item: IAutoMovieMotionHumanWork): void => { work.push(item); },
    }, [key])(key, 0));
    assert.ok(fitted.knee && fitted.wrist);
    assert.ok(vclose(fitted.knee, local(knee.worldPosition), AutoMovieCoreFilmTolerance.REFINEMENT));
    assert.ok(vclose(fitted.wrist.position, local(foot.worldPosition), AutoMovieCoreFilmTolerance.REFINEMENT));
    assert.equal(work.length, 1);
    assert.equal(frameReadsAfterFit, 1);
  }
});

/** A straight hinge loses its elbow or knee plane and keeps the fitted turn. */
test("keeps finite swivel through an extended arm and leg between bent keys", () => {
  const { body }: IScene = scene();
  const resolve: ReturnType<typeof prepareResolveHumanPosture> = prepareResolveHumanPosture(body);
  const angle: number = Math.PI / 180;
  for (const [limb, middle, end] of [
    ["rightArm", "rightLowerArm", "rightHand"],
    ["rightLeg", "rightLowerLeg", "rightFoot"],
  ] as const) {
    const bones: ReturnType<typeof preparePoseBones> = preparePoseBones(body, [middle, end]);
    const track: IAutoMovieMotionHumanPreparedLimb = requireMotionValue(prepareHumanLimbTrackResult({
      body,
      limb,
      start: 0,
      end: 1,
      command: "straight limb keys",
      keys: [8, 0, 8].map((bend: number, index: number): IHumanLimbKey => {
        const pose: IAutoMoviePose = resolve({
          root: { x: 0, y: body.measure.hipHeight, z: 0 },
          yaw: 0, pitch: 0, roll: 0,
          joints: { [middle]: [bend, 0, 0] },
          limbs: {},
        }).pose;
        const placed: IAutoMovieResolvedBones = bones(pose);
        const joint: IAutoMovieResolvedBone = placed[AutoMovieCoreBoneIndex[end]]!;
        return {
          type: index === 1 ? "pass" : "stop",
          time: index / 2,
          pose,
          goal: {
            point: joint.worldPosition,
            rotation: joint.worldRotation,
            bend: placed[AutoMovieCoreBoneIndex[middle]]!.worldPosition,
            reach: "exact",
          },
        };
      }),
    }));
    const read: ReturnType<typeof prepareReadPreparedScalar> = prepareReadPreparedScalar(track.swivel);
    const straight: number = read(0.5);
    const middleOf: number = (read(0) + read(1)) / 2;
    assert.ok(Number.isFinite(straight) && Math.abs(straight - middleOf) <= angle, limb);
  }
});

test("takes an authored place curve in place of the fitted one", () => {
  const { keys }: IScene = scene();
  const authored: IAutoMovieMotionHumanPreparedCurve = {
    times: [0, 1],
    width: 3,
    degree: 0,
    coefficients: [1, 2, 3],
  };
  const seen: (readonly IHumanLimbKey[])[] = [];
  const props: IHumanLimbTrackKeys = keys({});
  const track: IAutoMovieMotionHumanPreparedLimb = requireMotionValue(prepareHumanLimbTrackResult({
    ...props,
    position: (given: readonly IHumanLimbKey[]): IAutoMovieMotionHumanPreparedCurve => {
      seen.push(given);
      return authored;
    },
  }));
  assert.equal(track.position, authored);
  assertExactReading(seen, [props.keys]);
});

test("a prescribed curve receives the fitted knee and ankle in the same key frame", (): void => {
  const { keys }: IScene = scene();
  const props: IHumanLimbTrackKeys = keys({});
  const rotation: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
  const fitted: IHumanLimbKey[] = props.keys.map((key: IHumanLimbKey): IHumanLimbKey => ({
    ...key,
    freeAnkle: true,
    fitted: {
      swivel: 0,
      knee: { x: key.time, y: 0.5, z: 0 },
      wrist: { position: { x: -key.time, y: 0, z: 0 }, rotation },
    },
  }));
  let reads: number = 0;
  requireMotionValue(prepareHumanLimbTrackResult({
    ...props,
    limb: "rightLeg",
    keys: fitted,
    position: (given: readonly IHumanLimbKey[]): IAutoMovieMotionHumanPreparedCurve => {
      ++reads;
      assert.equal(given.length, fitted.length);
      for (const { goal, time } of given) {
        assert.ok(vclose(goal.bend, { x: time, y: 0.5, z: 0 }, 0));
        assert.ok(vclose(goal.point, { x: -time, y: 0, z: 0 }, 0));
      }
      return { times: [0, 1], width: 3, degree: 1, coefficients: [0, -1, 0, 0, 0, 0] };
    },
  }));
  assert.equal(reads, 1);
});

test("a prescribed drive uses the joint frames that kept the contact fixed", () => {
  const { keys }: IScene = scene();
  const props: IHumanLimbTrackKeys = keys({});
  const rotation: IAutoMovieQuaternion = { x: 0, y: 1, z: 0, w: 0 };
  const turned: IHumanLimbKey[] = props.keys.map((key: IHumanLimbKey): IHumanLimbKey => ({
    ...key,
    goal: { ...key.goal, point: { x: -0.1, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    fitted: { swivel: 0, twist: 0, wrist: { position: { x: 0.1, y: 0, z: 0 }, rotation } },
  }));
  const track: IAutoMovieMotionHumanPreparedLimb = requireMotionValue(prepareHumanLimbTrackResult({
    ...props,
    keys: turned,
    position: (given: readonly IHumanLimbKey[]): IAutoMovieMotionHumanPreparedCurve => {
      for (const { goal } of given) {
        const point: IAutoMovieVector3 = AutoMovieCoreRigidTransform.preparePoint({
          position: goal.point, rotation: goal.rotation,
        })({ x: 0.1, y: 0, z: 0 });
        assert.equal(AutoMovieCoreVector3.length(point), 0);
      }
      return { times: [0, 1], width: 3, degree: 0, coefficients: [given[0]!.goal.point.x, 0, 0] };
    },
  }));
  assert.equal(track.position.coefficients[0], 0.1);
});

test("refuses a path faster than the pace, 1.875 d / T at its peak", () => {
  const { keys }: IScene = scene();
  // A straight minimum-jerk stop-to-stop move of d = 0.1·√2 m over T = 1 s
  // peaks at 1.875 d / T (Flash and Hogan 1985).
  const peak: number = 1.875 * 0.1 * Math.SQRT2;
  const error: IAutoMovieMotionError = refusal(keys({ pace: peak * 0.98 }));
  assert.equal(error.kind, "reach");
  assert.equal(error.axis, "duration");
  requireMotionValue(prepareHumanLimbTrackResult(keys({ pace: peak * 1.02 })));
});

test("returns a duplicate key time as a curve finding without publishing a track", () => {
  const { keys }: IScene = scene();
  const original: IHumanLimbTrackKeys = keys({});
  const error: IAutoMovieMotionError = refusal(keys({
    keys: original.keys.map((key: IHumanLimbKey): IHumanLimbKey => ({ ...key, time: 0 })),
  }));
  assert.equal(error.kind, "parameter");
  assert.match(error.reason, /strictly increasing/);
});

test("refuses a goal in an absent frame and an exact goal past reach", () => {
  const { pose, goal, keys }: IScene = scene();
  const frame: IAutoMovieMotionError = refusal(
    keys({ input: "cup", keys: [{ type: "stop", time: 0, goal: goal(0.15, 0.2), pose }] }),
  );
  assert.equal(frame.kind, "parameter");
  assert.equal(frame.axis, "keys[0].frame");
  const reach: IAutoMovieMotionError = refusal(keys({
    keys: [
      { type: "stop", time: 0, goal: goal(0.15, 0.2), pose },
      { type: "stop", time: 1, goal: { ...goal(0, 3), reach: "exact" }, pose },
    ],
  }));
  assert.equal(reach.kind, "reach");
  assert.equal(reach.axis, "keys[1].leftArm.point");
  assert.ok(nclose(reach.location!.point!.z, goal(0, 3).point.z, 1e-12));
});

test("refuses a goal no elbow lays the hand on by its cause, not a degenerate chain", () => {
  const { body, pose, goal, keys }: IScene = scene();
  // The wrist asked onto its own shoulder: no hinged arm folds that far.
  const shoulder: IAutoMovieVector3 = preparePoseBones(body, ["leftUpperArm"])(pose)[
    AutoMovieCoreBoneIndex.leftUpperArm
  ]!.worldPosition;
  const error: IAutoMovieMotionError = refusal(keys({
    keys: [
      { type: "stop", time: 0, goal: goal(0.15, 0.2), pose },
      { type: "stop", time: 1, goal: { ...goal(0, 0), point: shoulder }, pose },
    ],
  }));
  assert.equal(error.kind, "reach");
  assert.equal(error.axis, "keys[1].goal");
  assert.ok(!error.reason.includes("degenerate"), error.reason);
  assert.match(error.reason, /no direction from its root/);
});
