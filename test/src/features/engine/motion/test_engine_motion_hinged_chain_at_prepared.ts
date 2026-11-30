import {
  AutoMovieEngineKinematics,
  AutoMovieEngineMotionKinematics,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieFitChainToTargetProps,
  IAutoMovieJointAxes,
  IAutoMovieSkeleton,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

/**
 * `prepareHingedChainAt` builds a hinged chain's setup once for one source and
 * places or reads it at any target: every placement and free reading equals the
 * one-shot `fitHingedChainAt` and `fitHingedChainAtFree` of the same request to
 * the bit.
 *
 * Scenarios, on a three-bone arm (shoulder free within its box, elbow a hinge,
 * wrist turned toward a requested rotation) with nine target and swivel pairs:
 *
 * 1. Each prepared placement equals the one-shot placement in every number, signed
 *    zero included, and each prepared free reading the one-shot reading.
 * 2. A second prepared source read in the reverse order gives the same placements,
 *    so a placement does not depend on what was placed before it.
 */
export function test_engine_motion_hinged_chain_at_prepared(): void {
  const axes: IAutoMovieJointAxes = {
    flexion: { x: 1, y: 0, z: 0 },
    abduction: { x: 0, y: 1, z: 0 },
    twist: { x: 0, y: 0, z: 1 },
  };
  function rest(z: number): IAutoMovieTransform {
    return {
      translation: { x: 0, y: 0, z },
      rotation: AutoMovieEngineQuaternion.identity(),
      scale: { x: 1, y: 1, z: 1 },
    };
  }
  const skeleton: IAutoMovieSkeleton = {
    id: "hinged-chain-at-prepared",
    bones: [
      {
        bone: "rightUpperArm",
        parent: null,
        rest: rest(0),
        constraint: {
          flexion: { min: -90, max: 170 },
          abduction: { min: -80, max: 80 },
          twist: { min: -90, max: 90 },
        },
      },
      {
        bone: "rightLowerArm",
        parent: "rightUpperArm",
        rest: rest(1),
        constraint: {
          flexion: { min: 0, max: 145 },
          abduction: null,
          twist: { min: -80, max: 80 },
        },
      },
      {
        bone: "rightHand",
        parent: "rightLowerArm",
        rest: rest(1),
        constraint: {
          flexion: { min: -70, max: 70 },
          abduction: { min: -30, max: 30 },
          twist: null,
        },
      },
    ],
  };
  function request(target: IAutoMovieVector3): IAutoMovieFitChainToTargetProps {
    return {
      skeleton,
      pose: { skeleton: skeleton.id, root: null, joints: [] },
      chain: {
        upper: "rightUpperArm",
        lower: "rightLowerArm",
        effector: "rightHand",
      },
      target,
      topology: AutoMovieEngineKinematics.indexSkeletonTopology(skeleton),
      jointAxes: {
        rightUpperArm: axes,
        rightLowerArm: { ...axes, twistPlacement: "distal" },
        rightHand: axes,
      },
      effectorRotation: AutoMovieEngineQuaternion.fromAxisAngle(
        axes.abduction,
        25,
      ),
    };
  }
  const cases: [IAutoMovieVector3, number][] = [
    [{ x: 0.3, y: 0, z: 1.5 }, 0],
    [{ x: 0.3, y: 0, z: 1.5 }, 40],
    [{ x: -0.4, y: 0.2, z: 1.2 }, -75],
    [{ x: -0.4, y: 0.2, z: 1.2 }, 120],
    [{ x: 0.1, y: -0.5, z: 1.0 }, 15],
    [{ x: 0.6, y: 0.6, z: 0.4 }, -150],
    [{ x: 0, y: 0, z: 1.9 }, 90],
    [{ x: 0.2, y: 0.9, z: 0.8 }, 0],
    [{ x: 0, y: 0, z: 2.5 }, 30],
  ];

  // 1. Prepared against one-shot, in order.
  const placer: AutoMovieEngineMotionKinematics.IHingedChainPlacer =
    AutoMovieEngineMotionKinematics.prepareHingedChainAt(
      request({ x: 0, y: 0, z: 2 }),
    );
  const placed: unknown[] = [];
  for (const [target, swivel] of cases) {
    const one: unknown = AutoMovieEngineMotionKinematics.fitHingedChainAt(
      request(target),
      swivel,
      0,
    );
    const prepared: unknown = placer.place(request(target), swivel, 0);
    placed.push(prepared);
    TestValidator.predicate(
      `the prepared placement at swivel ${swivel} is the one-shot one`,
      one !== null && same(one, prepared),
    );
    TestValidator.predicate(
      `the prepared free reading at swivel ${swivel} is the one-shot one`,
      same(
        AutoMovieEngineMotionKinematics.fitHingedChainAtFree(
          request(target),
          swivel,
          0,
        ),
        placer.free(request(target), swivel, 0),
      ),
    );
  }

  // 2. Another prepared source, read backwards.
  const again: AutoMovieEngineMotionKinematics.IHingedChainPlacer =
    AutoMovieEngineMotionKinematics.prepareHingedChainAt(
      request({ x: 0, y: 0, z: 2 }),
    );
  for (let k: number = cases.length - 1; k >= 0; --k) {
    const [target, swivel]: [IAutoMovieVector3, number] = cases[k]!;
    TestValidator.predicate(
      `a reversed read at swivel ${swivel} places the same chain`,
      same(placed[k], again.place(request(target), swivel, 0)),
    );
  }
}

/*
 * Whether two values hold the same numbers to the bit (`Object.is`, so -0 and
 * NaN count), with the same keys in every record and the same array lengths.
 */
function same(a: unknown, b: unknown): boolean {
  if (typeof a === "number" || typeof b === "number") return Object.is(a, b);
  if (
    typeof a !== "object" ||
    a === null ||
    typeof b !== "object" ||
    b === null
  )
    return a === b;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  const left: string[] = Object.keys(a);
  const right: string[] = Object.keys(b);
  return (
    left.length === right.length &&
    left.every(
      (key: string): boolean =>
        Object.prototype.hasOwnProperty.call(b, key) &&
        same(
          (a as Record<string, unknown>)[key],
          (b as Record<string, unknown>)[key],
        ),
    )
  );
}
