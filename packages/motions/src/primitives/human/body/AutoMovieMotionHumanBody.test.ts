import { AutoMovieGeometryHumanoidJointAxes } from "@automovie/geometry";
import {
  AutoMovieHumanDefaultHumanoidRom,
  AutoMovieHumanoidRestFrame,
} from "@automovie/human";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieHumanInput,
  IAutoMovieJointConstraint,
  IAutoMoviePose,
  IAutoMovieRigidTransform,
  IAutoMovieSkeleton,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { here } from "../../../internal/test/here";
import {
  heldPose,
  motionSession,
  readPerformance,
} from "../../../internal/test/motions/humanPerformance";
import { M_AVERAGE } from "../../../internal/test/people/M_AVERAGE";
import { AutoMovieMotionHumanChain } from "../chain/AutoMovieMotionHumanChain";

const location = here();

const SOURCE: string = "analytic-fixture";
const ANALYTIC_MASS_KG: number = 77.5;
const IDENTITY_FRAME: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

interface IAnalyticFixtureOptions {
  readonly id?: string;
  readonly leftAnkleY?: number;
  readonly rightAnkleY?: number;
  readonly floorY?: number;
  readonly massKg?: number | null;
  readonly prior?: IAutoMovieHumanInput["prior"];
  readonly observations?: readonly IAutoMovieHumanInput.IObservation[] | null;
  readonly segmentMasses?: readonly IAutoMovieHumanInput.ISegmentMass[] | null;
}

function analyticObservations(
  leftAnkleY: number = 0.09,
  rightAnkleY: number = 0.09,
  floorY: number = 0,
): IAutoMovieHumanInput.IObservation[] {
  const frame: IAutoMovieHumanInput.IObservation["frame"] = "left-up-forward-m";
  const posture: IAutoMovieHumanInput.IObservation["posture"] = "T";
  const row = (
    joint: IAutoMovieHumanInput.IObservation["joint"],
    center: IAutoMovieVector3,
    radius: number,
    extra: Partial<Omit<IAutoMovieHumanInput.IObservation, "joint" | "source" | "posture" | "frame" | "center" | "radius">> = {},
  ): IAutoMovieHumanInput.IObservation => ({
    joint,
    source: SOURCE,
    posture,
    frame,
    center,
    radius,
    ...extra,
  });

  const rows: IAutoMovieHumanInput.IObservation[] = [
    row("hips", { x: 0, y: 0.96, z: 0 }, 0.13, {
      transverse: { x: 1, y: 0, z: 0 },
      section: { breadth: 0.34, depth: 0.22 },
    }),
    row("spine", { x: 0, y: 1.08, z: 0 }, 0.1, {
      section: { breadth: 0.28, depth: 0.19 },
    }),
    row("chest", { x: 0, y: 1.21, z: 0 }, 0.12, {
      section: { breadth: 0.32, depth: 0.21 },
    }),
    row("neck", { x: 0, y: 1.42, z: -0.06 }, 0.05, {
      transverse: { x: 1, y: 0, z: 0 },
    }),
    row("atlas", { x: 0, y: 1.47, z: -0.03 }, 0.045),
    row("head", { x: 0, y: 1.52, z: 0 }, 0.087, {
      transverse: { x: 1, y: 0, z: 0 },
      toward: { x: 0, y: 1.72, z: 0.02 },
    }),
    row("jaw", { x: 0, y: 1.5, z: 0 }, 0.01, {
      transverse: { x: 1, y: 0, z: 0 },
      toward: { x: 0, y: 1.47, z: 0.09 },
    }),
  ];

  const fingerZ: readonly number[] = [0.012, 0, -0.01, -0.02];
  for (const [side, sign, ankleY] of [
    ["left", 1, leftAnkleY],
    ["right", -1, rightAnkleY],
  ] as const) {
    rows.push(
      row(`${side}Eye`, { x: sign * 0.032, y: 1.59, z: 0.075 }, 0.012, {
        transverse: { x: 1, y: 0, z: 0 },
        toward: { x: sign * 0.032, y: 1.59, z: 0.095 },
      }),
      row(`${side}Shoulder`, { x: sign * 0.07, y: 1.37, z: 0 }, 0.045, {
        transverse: { x: 0, y: 1, z: 0 },
      }),
      row(`${side}Scapula`, { x: sign * 0.19, y: 1.37, z: 0 }, 0.05),
      row(`${side}UpperArm`, { x: sign * 0.19, y: 1.37, z: 0 }, 0.05),
      row(`${side}LowerArm`, { x: sign * 0.46, y: 1.37, z: 0 }, 0.04),
      row(`${side}Hand`, { x: sign * 0.69, y: 1.37, z: 0 }, 0.03, {
        wristRadius: 0.03,
      }),
      row(`${side}ThumbMetacarpal`, { x: sign * 0.71, y: 1.37, z: 0.02 }, 0.011, {
        transverse: { x: 0, y: 1, z: 0 },
      }),
      row(`${side}ThumbProximal`, { x: sign * 0.74, y: 1.37, z: 0.035 }, 0.009),
      row(`${side}ThumbDistal`, { x: sign * 0.77, y: 1.37, z: 0.05 }, 0.007, {
        toward: { x: sign * 0.79, y: 1.37, z: 0.06 },
      }),
    );

    for (const [index, digit] of (["Index", "Middle", "Ring", "Little"] as const).entries()) {
      const z: number = fingerZ[index]!;
      rows.push(
        row(`${side}${digit}Proximal`, { x: sign * 0.75, y: 1.37, z }, 0.009, {
          transverse: { x: 0, y: 1, z: 0 },
        }),
        row(`${side}${digit}Intermediate`, { x: sign * 0.79, y: 1.37, z }, 0.008),
        row(`${side}${digit}Distal`, { x: sign * 0.82, y: 1.37, z }, 0.006, {
          toward: { x: sign * 0.84, y: 1.37, z },
        }),
      );
    }

    rows.push(
      row(`${side}UpperLeg`, { x: sign * 0.12, y: 0.93, z: 0 }, 0.085, {
        transverse: { x: 1, y: 0, z: 0 },
      }),
      row(`${side}LowerLeg`, { x: sign * 0.12, y: 0.5, z: 0 }, 0.055),
      row(`${side}Foot`, { x: sign * 0.12, y: ankleY, z: 0 }, 0.035, {
        transverse: { x: 1, y: 0, z: 0 },
        foot: {
          heel: { x: sign * 0.11, y: floorY, z: -0.06 },
          heelMiddle: { x: sign * 0.12, y: floorY + 0.03, z: -0.06 },
          heelBreadth: 0.06,
          ballMiddle: { x: sign * 0.12, y: floorY + 0.02, z: 0.14 },
          ballBreadth: 0.09,
        },
      }),
      row(`${side}Subtalar`, { x: sign * 0.12, y: ankleY, z: 0 }, 0.035),
      row(`${side}Midfoot`, { x: sign * 0.12, y: floorY + 0.045, z: 0.095 }, 0.03, {
        toward: { x: sign * 0.12, y: floorY + 0.035, z: 0.155 },
      }),
      row(`${side}HalluxProximal`, { x: sign * 0.11, y: floorY + 0.02, z: 0.16 }, 0.011, {
        transverse: { x: 1, y: 0, z: 0 },
      }),
      row(`${side}HalluxDistal`, { x: sign * 0.11, y: floorY + 0.02, z: 0.18 }, 0.009, {
        toward: { x: sign * 0.11, y: floorY + 0.02, z: 0.2 },
      }),
    );

    for (const [index, digit] of ([2, 3, 4, 5] as const).entries()) {
      const x: number = sign * (0.11 + 0.012 * (index + 1));
      const z0: number = 0.155 - 0.005 * index;
      rows.push(
        row(`${side}Toe${digit}Proximal`, { x, y: floorY + 0.02, z: z0 }, 0.008, {
          transverse: { x: 1, y: 0, z: 0 },
        }),
        row(`${side}Toe${digit}Intermediate`, { x, y: floorY + 0.02, z: z0 + 0.015 }, 0.007),
        row(`${side}Toe${digit}Distal`, { x, y: floorY + 0.02, z: z0 + 0.027 }, 0.006, {
          toward: { x, y: floorY + 0.02, z: z0 + 0.039 },
        }),
      );
    }
  }
  return rows;
}

function analyticSegmentMasses(): IAutoMovieHumanInput.ISegmentMass[] {
  // Exact binary64 dyadic values summing to 77.5 kg across all 49 carriers.
  const entry = (bone: AutoMovieHumanoidBone, massKg: number): IAutoMovieHumanInput.ISegmentMass => ({
    bone,
    massKg,
    source: SOURCE,
  });
  const rows: IAutoMovieHumanInput.ISegmentMass[] = [
    entry("hips", 10),
    entry("spine", 8),
    entry("chest", 14),
    entry("neck", 2),
    entry("head", 4.5),
  ];
  for (const side of ["left", "right"] as const) {
    rows.push(
      entry(`${side}UpperArm`, 2.5),
      entry(`${side}LowerArm`, 1.5),
      entry(`${side}Hand`, 0.5),
      entry(`${side}ThumbMetacarpal`, 0.015625),
      entry(`${side}ThumbProximal`, 0.015625),
      entry(`${side}ThumbDistal`, 0.015625),
    );
    for (const digit of ["Index", "Middle", "Ring", "Little"] as const) {
      rows.push(
        entry(`${side}${digit}Proximal`, 0.015625),
        entry(`${side}${digit}Intermediate`, 0.015625),
        entry(`${side}${digit}Distal`, 0.015625),
      );
    }
    rows.push(
      entry(`${side}UpperLeg`, 9),
      entry(`${side}LowerLeg`, 4.5),
      entry(`${side}Foot`, 1),
      entry(`${side}Toes`, 0.265625),
    );
  }
  return rows;
}

function analyticHuman(options: IAnalyticFixtureOptions = {}): IAutoMovieHumanInput {
  const {
    id = "analytic-average",
    leftAnkleY = 0.09,
    rightAnkleY = 0.09,
    floorY = 0,
    massKg = ANALYTIC_MASS_KG,
    prior,
    observations = analyticObservations(leftAnkleY, rightAnkleY, floorY),
    segmentMasses = analyticSegmentMasses(),
  } = options;
  return {
    type: "human",
    id,
    location,
    parameters: {
      ...M_AVERAGE.params,
      body: {
        anatomy: {
          ...M_AVERAGE.params.body.anatomy,
          chestDepth: 220,
          chestBreadth: 320,
          axillaryArmCircumference: 320,
        },
      },
    },
    ...(massKg === null ? {} : { massKg }),
    ...(prior === undefined ? {} : { prior }),
    ...(observations === null ? {} : { observations }),
    ...(segmentMasses === null ? {} : { segmentMasses }),
  };
}

function overrideBoneConstraint(
  skeleton: IAutoMovieSkeleton,
  bone: AutoMovieHumanoidBone,
  constraint: IAutoMovieJointConstraint,
): IAutoMovieSkeleton {
  return {
    ...skeleton,
    bones: skeleton.bones.map((entry) =>
      entry.bone === bone ? { ...entry, constraint } : entry,
    ),
  };
}

describe("compiler humanoid body products", () => {
  test("humanoid, measure and humanSegments produce deterministic canonical rig and physical segments from attributed observations and masses", () => {
    const compiler = motionSession();
    const human: IAutoMovieHumanInput = analyticHuman();

    const first = compiler.model.product(human, { type: "humanoid" });
    const second = compiler.model.product(human, { type: "humanoid" });
    if (!first.success) assert.fail(JSON.stringify(first.errors));
    if (!second.success) assert.fail(JSON.stringify(second.errors));
    assert.equal(first.value.skeleton.id, human.id);
    assert.ok(first.value.skeleton.bones.length > 0);
    assert.deepEqual(first.value.joints, second.value.joints);

    const measure = compiler.model.product(human, { type: "measure" });
    if (!measure.success) assert.fail(JSON.stringify(measure.errors));
    assert.ok(Math.abs(measure.value.stature - M_AVERAGE.params.body.anatomy.stature! / 1000) < 1e-12);
    assert.equal(measure.value.mass, ANALYTIC_MASS_KG);
    assert.ok(Math.abs(measure.value.upperArm - 0.27) < 1e-12);
    assert.ok(Math.abs(measure.value.forearm - 0.23) < 1e-12);
    assert.ok(Math.abs(measure.value.hand - 0.15) < 1e-12);
    assert.ok(Math.abs(measure.value.thigh - 0.43) < 1e-12);
    assert.ok(Math.abs(measure.value.shank - 0.41) < 1e-12);
    assert.ok(Math.abs(measure.value.ankleHeight - 0.09) < 1e-12);

    const segments = compiler.model.product(human, { type: "humanSegments" });
    if (!segments.success) assert.fail(JSON.stringify(segments.errors));
    assert.equal(segments.value.segments.length, 49);
    assert.equal(segments.value.mass, ANALYTIC_MASS_KG);
    assert.ok(segments.value.provenance.includes(SOURCE));
    for (const segment of segments.value.segments) {
      assert.ok(segment.mass > 0);
      assert.ok(segment.shapes.length > 0);
      assert.ok(segment.inertia.x > 0 && segment.inertia.y > 0 && segment.inertia.z > 0);
    }

    const withMassPrior: IAutoMovieHumanInput = analyticHuman({
      id: "analytic-mass-prior",
      massKg: null,
      prior: { type: "mass", ageYears: 30, massKg: ANALYTIC_MASS_KG },
    });
    const segmentsFromPrior = compiler.model.product(withMassPrior, { type: "humanSegments" });
    if (!segmentsFromPrior.success) assert.fail(JSON.stringify(segmentsFromPrior.errors));
    assert.equal(segmentsFromPrior.value.mass, ANALYTIC_MASS_KG);
    assert.equal(segmentsFromPrior.value.segments.length, segments.value.segments.length);
  });

  test("a person without joints is refused, and masses that are missing or disagree are named beside the masses drawn", () => {
    const compiler = motionSession();
    const withoutObservations: IAutoMovieHumanInput = analyticHuman({
      id: "without-observations",
      observations: null,
    });

    assert.equal(compiler.model.product(withoutObservations, { type: "humanoid" }).success, false);
    assert.equal(compiler.model.product(withoutObservations, { type: "measure" }).success, false);
    assert.equal(
      compiler.model.product(withoutObservations, { type: "bodyMeasure", name: "ankleHeight" }).success,
      false,
    );
    assert.equal(
      compiler.model.product(withoutObservations, { type: "humanoidSite", site: "soleLeft" }).success,
      false,
    );
    assert.equal(compiler.model.product(withoutObservations, { type: "humanSegments" }).success, false);

    const weigh = (options: IAnalyticFixtureOptions): { mass: number; told: string[] } => {
      const result = compiler.model.product(analyticHuman(options), { type: "humanSegments" });
      if (!result.success) assert.fail(JSON.stringify(result.errors));
      assert.equal(result.value.segments.length, 49);
      return { mass: result.value.mass, told: (result.warnings ?? []).map(({ path }) => path) };
    };
    const unweighed = weigh({ id: "without-segment-masses", segmentMasses: null });
    assert.equal(unweighed.mass, ANALYTIC_MASS_KG);
    assert.equal(unweighed.told.length, 1);
    // The rig of the same person has these masses too and says where they come from.
    const rig = compiler.model.product(analyticHuman({ id: "rig-without-segment-masses", segmentMasses: null }), { type: "rig" });
    if (!rig.success) assert.fail(JSON.stringify(rig.errors));
    assert.ok(Math.abs(rig.value.links.reduce((sum, { mass }) => sum + mass!.mass, 0) - ANALYTIC_MASS_KG) < 1e-9);
    assert.equal((rig.warnings ?? []).filter(({ path }) => path.includes("segmentMasses")).length, 1);

    const missingDigit: IAutoMovieHumanInput.ISegmentMass[] = analyticSegmentMasses().filter(
      (row) => row.bone !== "leftIndexDistal",
    );
    const digitless = weigh({ id: "missing-digit-carrier", segmentMasses: missingDigit });
    assert.equal(digitless.mass, ANALYTIC_MASS_KG);
    assert.equal(digitless.told.length, 1);

    // The weighed parts give the weight that nobody states.
    assert.deepEqual(weigh({ id: "without-mass", massKg: null }), { mass: ANALYTIC_MASS_KG, told: [] });
    const mismatched = weigh({ id: "mismatched-mass", massKg: ANALYTIC_MASS_KG + 1 });
    assert.equal(mismatched.mass, ANALYTIC_MASS_KG);
    assert.equal(mismatched.told.length, 1);

    const unknown = compiler.model.product(
      analyticHuman({ id: "no-weight", massKg: null, segmentMasses: null }), { type: "humanSegments" });
    assert.ok(!unknown.success);
    assert.equal(unknown.value, null);
    assert.ok(unknown.errors.some(({ path }) => path.includes("massKg")));
  });

  test("validatePose enforces default elbow ROM, individual narrower bone constraints and shoulder limits", () => {
    const compiler = motionSession();
    const humanoid = compiler.model.product(analyticHuman({ id: "analytic-rom" }), { type: "humanoid" });
    if (!humanoid.success) assert.fail(JSON.stringify(humanoid.errors));
    const skeleton: IAutoMovieSkeleton = humanoid.value.skeleton;

    const elbowRange = AutoMovieHumanDefaultHumanoidRom.leftLowerArm?.flexion;
    assert.ok(elbowRange !== undefined && elbowRange !== null);
    const validElbow: IAutoMoviePose = {
      skeleton: skeleton.id,
      root: null,
      joints: [{ bone: "leftLowerArm", flexion: 60, abduction: 0, twist: 0 }],
    };
    assert.equal(compiler.motion.audit.validatePose(validElbow, skeleton).success, true);

    const exceededElbow: IAutoMoviePose = {
      skeleton: skeleton.id,
      root: null,
      joints: [{ bone: "leftLowerArm", flexion: elbowRange.max + 40, abduction: 0, twist: 0 }],
    };
    const elbowRefusal = compiler.motion.audit.validatePose(exceededElbow, skeleton);
    assert.equal(elbowRefusal.success, false);
    if (!elbowRefusal.success)
      assert.ok(elbowRefusal.errors.some((e) => e.kind === "rom" && e.path === "$input.joints[0].flexion"));

    const immobileElbowAxis = compiler.motion.audit.validatePose(
      { skeleton: skeleton.id, root: null, joints: [{ bone: "leftLowerArm", flexion: 60, abduction: 20, twist: 0 }] },
      skeleton,
    );
    assert.equal(immobileElbowAxis.success, false);
    if (!immobileElbowAxis.success)
      assert.ok(immobileElbowAxis.errors.some((e) => e.kind === "rom" && e.path === "$input.joints[0].abduction"));

    const narrowedElbowSkeleton: IAutoMovieSkeleton = overrideBoneConstraint(skeleton, "leftLowerArm", {
      flexion: { min: 0, max: 90 },
      abduction: null,
      twist: { min: -45, max: 45 },
    });
    const midRangeElbow: IAutoMoviePose = {
      skeleton: skeleton.id,
      root: null,
      joints: [{ bone: "leftLowerArm", flexion: 110, abduction: 0, twist: 0 }],
    };
    assert.equal(compiler.motion.audit.validatePose(midRangeElbow, skeleton).success, true);
    const narrowedElbowRefusal = compiler.motion.audit.validatePose(midRangeElbow, narrowedElbowSkeleton);
    assert.equal(narrowedElbowRefusal.success, false);
    if (!narrowedElbowRefusal.success) {
      assert.ok(
        narrowedElbowRefusal.errors.some(
          (e) => e.kind === "rom" && e.path === "$input.joints[0].flexion" && Math.abs((e.overshoot ?? 0) - 20) < 1e-9,
        ),
      );
    }

    const defaultUpperArm = AutoMovieHumanDefaultHumanoidRom.leftUpperArm;
    assert.ok(defaultUpperArm?.swingTwist !== undefined && defaultUpperArm.swingTwist !== null);
    const forwardArm: IAutoMoviePose = {
      skeleton: skeleton.id,
      root: null,
      joints: [{ bone: "leftUpperArm", flexion: 90, abduction: 90, twist: 0 }],
    };
    assert.equal(compiler.motion.audit.validatePose(forwardArm, skeleton).success, true);

    const narrowedShoulderSkeleton: IAutoMovieSkeleton = overrideBoneConstraint(skeleton, "leftUpperArm", {
      ...defaultUpperArm,
      swingTwist: { ...defaultUpperArm.swingTwist, reach: 60 },
    });
    const narrowedShoulderRefusal = compiler.motion.audit.validatePose(forwardArm, narrowedShoulderSkeleton);
    assert.equal(narrowedShoulderRefusal.success, false);
    if (!narrowedShoulderRefusal.success)
      assert.ok(narrowedShoulderRefusal.errors.some((e) => e.kind === "rom" && e.path === "$input.joints[0].swing"));

    const backwardArm: IAutoMoviePose = {
      skeleton: skeleton.id,
      root: null,
      joints: [{ bone: "leftUpperArm", flexion: -90, abduction: 90, twist: 0 }],
    };
    const shoulderSwingRefusal = compiler.motion.audit.validatePose(backwardArm, skeleton);
    assert.equal(shoulderSwingRefusal.success, false);
    if (!shoulderSwingRefusal.success)
      assert.ok(shoulderSwingRefusal.errors.some((e) => e.kind === "rom" && e.path === "$input.joints[0].swing"));

    const overTwistedArm: IAutoMoviePose = {
      skeleton: skeleton.id,
      root: null,
      joints: [{ bone: "leftUpperArm", flexion: 0, abduction: 90, twist: defaultUpperArm.swingTwist.twist.max + 15 }],
    };
    const shoulderTwistRefusal = compiler.motion.audit.validatePose(overTwistedArm, skeleton);
    assert.equal(shoulderTwistRefusal.success, false);
    if (!shoulderTwistRefusal.success)
      assert.ok(shoulderTwistRefusal.errors.some((e) => e.kind === "rom" && e.path === "$input.joints[0].twist"));

    const clavicleRange = AutoMovieHumanDefaultHumanoidRom.leftShoulder?.flexion;
    assert.ok(clavicleRange !== undefined && clavicleRange !== null);
    assert.equal(
      compiler.motion.audit.validatePose(
        { skeleton: skeleton.id, root: null, joints: [{ bone: "leftShoulder", flexion: 10, abduction: 10, twist: 0 }] },
        skeleton,
      ).success,
      true,
    );
    const clavicleRefusal = compiler.motion.audit.validatePose(
      { skeleton: skeleton.id, root: null, joints: [{ bone: "leftShoulder", flexion: clavicleRange.max + 15, abduction: 0, twist: 0 }] },
      skeleton,
    );
    assert.equal(clavicleRefusal.success, false);
    if (!clavicleRefusal.success)
      assert.ok(clavicleRefusal.errors.some((e) => e.kind === "rom" && e.path === "$input.joints[0].flexion"));
  });

  test("ankle/sole chain resolves canonical foot hierarchy, plantar sockets and ankle articulation", () => {
    const compiler = motionSession();
    const human: IAutoMovieHumanInput = analyticHuman({ id: "analytic-ankle-sole" });
    const humanoid = compiler.model.product(human, { type: "humanoid" });
    if (!humanoid.success) assert.fail(JSON.stringify(humanoid.errors));
    const { skeleton, joints } = humanoid.value;

    const boneByName = new Map(skeleton.bones.map((entry) => [entry.bone, entry]));
    for (const [side, Side] of [["left", "Left"], ["right", "Right"]] as const) {
      assert.equal(boneByName.get(`${side}Foot`)?.parent, `${side}LowerLeg`);
      assert.equal(boneByName.get(`${side}Toes`)?.parent, `${side}Foot`);
      assert.equal(joints.find((j) => j.bone === `${side}Subtalar`)?.carrier, `${side}Foot`);
      assert.equal(joints.find((j) => j.bone === `${side}Midfoot`)?.carrier, `${side}Foot`);
      assert.equal(joints.find((j) => j.bone === `${side}HalluxProximal`)?.carrier, `${side}Toes`);
      assert.equal(joints.find((j) => j.bone === `${side}HalluxDistal`)?.carrier, `${side}Toes`);

      const heel = compiler.model.product(human, { type: "humanoidSite", site: `heel${Side}` });
      const ball = compiler.model.product(human, { type: "humanoidSite", site: `ball${Side}` });
      const sole = compiler.model.product(human, { type: "humanoidSite", site: `sole${Side}` });
      const toe = compiler.model.product(human, { type: "humanoidSite", site: `toe${Side}` });
      if (!heel.success) assert.fail(JSON.stringify(heel.errors));
      if (!ball.success) assert.fail(JSON.stringify(ball.errors));
      if (!sole.success) assert.fail(JSON.stringify(sole.errors));
      if (!toe.success) assert.fail(JSON.stringify(toe.errors));

      for (const plantar of [heel.value, ball.value, sole.value]) {
        assert.equal(plantar.bone, `${side}Foot`);
        assert.ok(Math.abs(plantar.point.y + 0.09) < 1e-12);
        assert.deepEqual(plantar.normal, { x: 0, y: -1, z: 0 });
        assert.deepEqual(plantar.forward, { x: 0, y: 0, z: 1 });
      }
      assert.ok(sole.value.point.z > heel.value.point.z && sole.value.point.z < ball.value.point.z);
      assert.equal(toe.value.bone, `${side}Toes`);
      assert.ok(toe.value.point.y < 0 && 0.02 + toe.value.point.y > 0);
    }

    const rig = compiler.motion.query.prepareRig({
      skeleton,
      jointAxes: AutoMovieGeometryHumanoidJointAxes,
      restFrames: AutoMovieHumanoidRestFrame,
    });
    if (!rig.success) assert.fail(JSON.stringify(rig.errors));
    const rest = rig.value.read({ pose: { skeleton: skeleton.id, root: null, joints: [] } });
    if (!rest.success) assert.fail(JSON.stringify(rest.errors));
    const restAnkle = rest.value.bones.find((b) => b.bone === "leftFoot")!;
    const restToes = rest.value.bones.find((b) => b.bone === "leftToes")!;
    assert.ok(Math.abs(restAnkle.worldPosition.y - 0.09) < 1e-12);
    assert.ok(Math.abs(restToes.worldPosition.y - 0.02) < 1e-12);

    const dorsiflexed = rig.value.read({
      pose: {
        skeleton: skeleton.id,
        root: null,
        joints: [{ bone: "leftFoot", flexion: 15, abduction: 0, twist: 0 }],
      },
    });
    if (!dorsiflexed.success) assert.fail(JSON.stringify(dorsiflexed.errors));
    const bentAnkle = dorsiflexed.value.bones.find((b) => b.bone === "leftFoot")!;
    const bentToes = dorsiflexed.value.bones.find((b) => b.bone === "leftToes")!;
    assert.deepEqual(bentAnkle.worldPosition, restAnkle.worldPosition);
    assert.ok(bentToes.worldPosition.y > restToes.worldPosition.y);
  });

  test("root posture validation, rigid root transform and floor lower than the lower ankle", () => {
    const compiler = motionSession();
    const asymmetric: IAutoMovieHumanInput = analyticHuman({
      id: "analytic-root-and-floor",
      leftAnkleY: 0.09,
      rightAnkleY: 0.08,
      floorY: 0,
    });
    const humanoid = compiler.model.product(asymmetric, { type: "humanoid" });
    if (!humanoid.success) assert.fail(JSON.stringify(humanoid.errors));
    const skeleton: IAutoMovieSkeleton = humanoid.value.skeleton;

    const validRoot: NonNullable<IAutoMoviePose["root"]> = {
      translation: { x: 1.25, y: 0.25, z: -0.5 },
      rotation: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 },
      scale: { x: 1, y: 1, z: 1 },
    };
    const rootedPose: IAutoMoviePose = { skeleton: skeleton.id, root: validRoot, joints: [] };
    assert.equal(compiler.motion.audit.validatePose(rootedPose, skeleton).success, true);

    const badRotation = compiler.motion.audit.validatePose(
      { ...rootedPose, root: { ...validRoot, rotation: { x: 0, y: 0, z: 0, w: 2 } } },
      skeleton,
    );
    assert.equal(badRotation.success, false);
    if (!badRotation.success)
      assert.ok(badRotation.errors.some((e) => e.kind === "range" && e.path === "$input.root.rotation"));

    const badScale = compiler.motion.audit.validatePose(
      { ...rootedPose, root: { ...validRoot, scale: { x: 1, y: 0, z: 1 } } },
      skeleton,
    );
    assert.equal(badScale.success, false);
    if (!badScale.success)
      assert.ok(badScale.errors.some((e) => e.kind === "range" && e.path === "$input.root.scale.y"));

    const rig = compiler.motion.query.prepareRig({
      skeleton,
      jointAxes: AutoMovieGeometryHumanoidJointAxes,
      restFrames: AutoMovieHumanoidRestFrame,
    });
    if (!rig.success) assert.fail(JSON.stringify(rig.errors));
    const rest = rig.value.read({ pose: { skeleton: skeleton.id, root: null, joints: [] } });
    const moved = rig.value.read({ pose: rootedPose });
    if (!rest.success) assert.fail(JSON.stringify(rest.errors));
    if (!moved.success) assert.fail(JSON.stringify(moved.errors));

    const restHips = rest.value.bones.find((b) => b.bone === "hips")!.worldPosition;
    const restLeftAnkle = rest.value.bones.find((b) => b.bone === "leftFoot")!.worldPosition;
    const movedHips = moved.value.bones.find((b) => b.bone === "hips")!.worldPosition;
    const movedLeftAnkle = moved.value.bones.find((b) => b.bone === "leftFoot")!.worldPosition;
    assert.ok(Math.abs(movedHips.x - 1.25) < 1e-12);
    assert.ok(Math.abs(movedHips.y - (0.96 + 0.25)) < 1e-12);
    assert.ok(Math.abs(movedHips.z + 0.5) < 1e-12);
    assert.ok(Math.abs(movedLeftAnkle.x - 1.25) < 1e-12);
    assert.ok(Math.abs(movedLeftAnkle.y - (0.09 + 0.25)) < 1e-12);
    assert.ok(Math.abs(movedLeftAnkle.z - (-0.5 - 0.12)) < 1e-12);
    assert.ok(
      Math.abs(
        Math.hypot(
          movedHips.x - movedLeftAnkle.x,
          movedHips.y - movedLeftAnkle.y,
          movedHips.z - movedLeftAnkle.z,
        ) - Math.hypot(
          restHips.x - restLeftAnkle.x,
          restHips.y - restLeftAnkle.y,
          restHips.z - restLeftAnkle.z,
        ),
      ) < 1e-12,
    );

    const prepared = compiler.motion.author.prepare(
      {
        type: "performance",
        id: "asymmetric-floor-check",
        location,
        performers: [
          {
            id: "a",
            location,
            source: { type: "spawn", subject: asymmetric, frame: IDENTITY_FRAME },
            actions: AutoMovieMotionHumanChain.subject("a")
              .play({ id: "stand", location, ...heldPose("stand", 0.1) })
              .actions,
          },
        ],
      },
      {
        shapes: ["a"],
        mass: ["a"],
        keypoints: ["a"],
        frames: [
          { type: "joint", performer: "a", path: ["leftFoot"] },
          { type: "joint", performer: "a", path: ["rightFoot"] },
          { type: "site", performer: "a", path: ["heelLeft"] },
          { type: "site", performer: "a", path: ["ballLeft"] },
          { type: "site", performer: "a", path: ["soleLeft"] },
          { type: "site", performer: "a", path: ["heelRight"] },
          { type: "site", performer: "a", path: ["ballRight"] },
          { type: "site", performer: "a", path: ["soleRight"] },
        ],
      },
    );
    if (!prepared.success) assert.fail(JSON.stringify(prepared.errors));

    const frames = readPerformance(prepared.value, 0).performers[0]!.frames;
    const world = (name: string): IAutoMovieVector3 => {
      const found = frames.find((entry) => entry.path[0] === name);
      assert.ok(found !== undefined, `missing frame ${name}`);
      return found.world.translation;
    };
    const leftAnkle: number = world("leftFoot").y;
    const rightAnkle: number = world("rightFoot").y;
    const lowerAnkle: number = Math.min(leftAnkle, rightAnkle);
    assert.ok(Math.abs(leftAnkle - 0.09) < 1e-12);
    assert.ok(Math.abs(rightAnkle - 0.08) < 1e-12);
    assert.ok(lowerAnkle < leftAnkle);

    for (const site of ["heelLeft", "ballLeft", "soleLeft", "heelRight", "ballRight", "soleRight"] as const) {
      const height: number = world(site).y;
      assert.ok(Math.abs(height) < 1e-12, `${site} stands on floor`);
      assert.ok(height < lowerAnkle, `${site} is below the lower ankle`);
    }

    const extent = compiler.motion.audit.boneExtent(prepared.value, {
      subject: "a",
      bones: "all",
      at: { filmSecond: 0 },
      along: { x: 0, y: 1, z: 0 },
    });
    if (!extent.success) assert.fail(JSON.stringify(extent.errors));
    assert.ok(Math.abs(extent.value.min) < 1e-12);
    assert.ok(extent.value.min < lowerAnkle);
  });
});
