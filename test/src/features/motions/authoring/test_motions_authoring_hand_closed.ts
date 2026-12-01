import {
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieGripKind,
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieCurlChainUntilContact,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGrip,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanHand } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanHand";
import { HumanHand } from "../../../../../packages/motions/src/posture/internal/HumanHand";
import { poseBones } from "../../../../../packages/motions/src/posture/internal/poseBones";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import type { IHumanColliderPlacementPlaced } from "../../../../../packages/motions/src/posture/internal/IHumanColliderPlacementPlaced";
import { prepareHumanCollidersPlaced } from "../../../../../packages/motions/src/posture/internal/prepareHumanCollidersPlaced";

/**
 * `AutoMovieMotionHumanHand.closed` closes every digit without folding it
 * through a neighbour, at the body's per-phalanx radii.
 *
 * Scenarios:
 *
 * 1. Over two bodies and both hands, close each grip kind (power, lateral,
 *    hook, precision) on a 30 mm box at the index tip, where the fingers curl
 *    past the box into a fist, and close a power grip on 24, 32 and 40 mm bars
 *    laid on the palm.
 * 2. No phalanx of one digit lies inside a phalanx of another digit of the
 *    same hand.
 * 3. The same call twice gives the same angles.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the grip kinds, the objects, the neighbour clearance and determinism.
 * @evidence contracts/development/testing.md#behavioral-verification Closes stored bodies' hands through the public owner and reads the hand's placed colliders.
 * @evidence contracts/development/testing.md#independent-expectations Two solids that touch at most have a signed distance of zero; a phalanx folded through a neighbour reads a negative one, as the 1.2 mm a ring distal reached into a little finger's base before closure took its neighbours as obstacles.
 */
export async function test_motions_authoring_hand_closed(): Promise<void> {
  for (const name of ["m-average", "f-small"] as const) {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody(name);
    for (const side of ["left", "right"] as const) {
      const rest: IAutoMovieResolvedBone = poseBones(body, {
        skeleton: body.skeleton.id,
        root: null,
        joints: [],
      }).get(`${side}Hand`)!;
      const wrist: IAutoMovieMotionHumanHand.IWrist = {
        point: rest.worldPosition,
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      };
      const tip: IAutoMovieVector3 = place(
        rest,
        HumanHand.offset(body, side, "indexTip", "relaxed").point,
      );
      for (const grip of GRIPS) {
        const closed: IAutoMovieMotionHumanGrip.ICloseResult =
          AutoMovieMotionHumanHand.closed(body, {
            side,
            grip,
            hand: wrist,
            colliders: [box(tip, 0.03)],
          });
        const deepest: number = neighbours(body, side, closed.joints);
        TestValidator.predicate(
          `${name} ${side} ${grip} on a 30 mm box: no digit inside another (${(deepest * 1000).toFixed(2)} mm)`,
          deepest >= -ROUNDING,
        );
      }
      const palm: IAutoMovieMotionHumanHand.IFrame = HumanHand.offset(
        body,
        side,
        "palm",
        "flat",
      );
      for (const radius of [0.012, 0.016, 0.02]) {
        const at: IAutoMovieVector3 = place(
          rest,
          AutoMovieEngineVector3.addScaled(palm.point, palm.normal, radius),
        );
        const bar: IAutoMovieCurlChainUntilContact.ICollider = {
          shape: {
            id: "bar",
            kind: "capsule",
            material: "steel",
            radius,
            halfLength: 0.1,
            transform: {
              position: { x: 0, y: 0, z: 0 },
              rotation: { x: 0, y: 0, z: 0, w: 1 },
            },
          },
          frame: {
            position: at,
            rotation: AutoMovieEngineQuaternion.fromAxisAngle(
              { x: 1, y: 0, z: 0 },
              90,
            ),
          },
        };
        const closed: IAutoMovieMotionHumanGrip.ICloseResult =
          AutoMovieMotionHumanHand.closed(body, {
            side,
            grip: "power",
            hand: wrist,
            colliders: [bar],
          });
        TestValidator.predicate(
          `${name} ${side} power on a ${radius * 2000} mm bar: no digit inside another`,
          neighbours(body, side, closed.joints) >= -ROUNDING,
        );
        const again: IAutoMovieMotionHumanGrip.ICloseResult =
          AutoMovieMotionHumanHand.closed(body, {
            side,
            grip: "power",
            hand: wrist,
            colliders: [bar],
          });
        TestValidator.predicate(
          `${name} ${side} power on a ${radius * 2000} mm bar: deterministic`,
          JSON.stringify(again) === JSON.stringify(closed),
        );
      }
    }
  }
}

/* The deepest any phalanx of one digit lies in a phalanx of another, metres. */
function neighbours(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  joints: IAutoMovieMotionHumanPosture["joints"],
): number {
  const digits: readonly string[] = ["Thumb", "Index", "Middle", "Ring", "Little"];
  const names: Set<AutoMovieHumanoidBone> = new Set<AutoMovieHumanoidBone>(
    digits.flatMap((digit: string): AutoMovieHumanoidBone[] =>
      ["Metacarpal", "Proximal", "Intermediate", "Distal"].map(
        (part: string): AutoMovieHumanoidBone =>
          `${side}${digit}${part}` as AutoMovieHumanoidBone,
      ),
    ),
  );
  const bones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone> =
    poseBones(body, {
      skeleton: body.skeleton.id,
      root: null,
      joints: (Object.keys(joints) as AutoMovieHumanoidBone[]).map(
        (bone: AutoMovieHumanoidBone): IAutoMovieJointPose => {
          const [flexion, abduction, twist] = joints[bone]!;
          return { bone, flexion, abduction, twist };
        },
      ),
    });
  const placed: readonly IHumanColliderPlacementPlaced[] =
    prepareHumanCollidersPlaced(body, names)(bones);
  function digitOf(bone: string): string {
    return digits.find((digit: string): boolean => bone.includes(digit))!;
  }
  let deepest: number = Infinity;
  for (let i: number = 0; i < placed.length; ++i)
    for (let j: number = i + 1; j < placed.length; ++j) {
      const a: IHumanColliderPlacementPlaced = placed[i]!;
      const b: IHumanColliderPlacementPlaced = placed[j]!;
      if (digitOf(a.bone) === digitOf(b.bone)) continue;
      for (const sa of a.shapes)
        for (const sb of b.shapes)
          deepest = Math.min(
            deepest,
            AutoMovieEnginePhysics.physicalShapePairDistance(
              a.pose,
              sa,
              b.pose,
              sb,
            ),
          );
    }
  return deepest;
}

function place(
  rest: IAutoMovieResolvedBone,
  local: IAutoMovieVector3,
): IAutoMovieVector3 {
  return AutoMovieEngineVector3.add(
    rest.worldPosition,
    AutoMovieEngineQuaternion.rotateVector(rest.worldRotation, local),
  );
}

function box(
  at: IAutoMovieVector3,
  size: number,
): IAutoMovieCurlChainUntilContact.ICollider {
  return {
    shape: {
      id: "box",
      kind: "box",
      material: "wood",
      halfExtents: { x: size / 2, y: size / 2, z: size / 2 },
      transform: {
        position: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
    },
    frame: { position: at, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  };
}

const GRIPS: readonly AutoMovieGripKind[] = [
  "power",
  "lateral",
  "hook",
  "precision",
];

/* Rounding of a contact the closure stops at, metres. */
const ROUNDING: number = 1e-6;
