import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieCurlChainUntilContact,
  IAutoMovieMotionHumanHand,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { FamilyCaseKit } from "../../../../../packages/motions/src/executable/cases/FamilyCaseKit";
import { HumanGraspHand } from "../../../../../packages/motions/src/handling/internal/HumanGraspHand";
import { HumanGrip } from "../../../../../packages/motions/src/handling/internal/HumanGrip";
import { HumanHand } from "../../../../../packages/motions/src/posture/internal/HumanHand";
import { poseBones } from "../../../../../packages/motions/src/posture/internal/poseBones";

/**
 * A power grip closed on a bar laid along the palm's diagonal wraps the bar
 * along its line, its pads on the bar and no digit inside it.
 *
 * Scenarios:
 *
 * 1. Lay each hand's grasp on an 18 mm rail tilted to the power grip's own
 *    diagonal across the palm (`HumanGraspHand.oblique`, the hypothenar to the
 *    web between the thumb and the index finger).
 * 2. Close the power grip on the rail alone.
 * 3. The index and middle pads lie on the rail's surface within 4 mm, and no
 *    closing digit ends inside the rail.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the oblique power grip, the rail and the two contact readings it must keep.
 * @evidence contracts/development/testing.md#behavioral-verification Closes the product's power grip on a stored body's hand laid by the product's own grasp frame, and reads the displayed pads and the closure's gaps.
 * @evidence contracts/development/testing.md#independent-expectations A pad on the rail lies its radius from the rail's axis, so its distance from the surface is the contact error; 4 mm is the pad tolerance a shared carry holds a rail grip to, and a closing digit's gap below zero is a phalanx inside the rail.
 */
export function test_motions_handling_grip_oblique_rail(): void {
  const { body } = FamilyCaseKit.body("m-average");
  const centre: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  // The rail's core runs along the capsule's own +Y, turned onto world +X.
  const turn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.fromAxisAngle(
    { x: 0, y: 0, z: 1 },
    -90,
  );
  const rail: IAutoMovieCurlChainUntilContact.ICollider = {
    shape: {
      id: "rail",
      kind: "capsule",
      radius: RADIUS,
      halfLength: HALF_LENGTH,
      transform: {
        position: { x: 0, y: 0, z: 0 },
        rotation: AutoMovieEngineQuaternion.identity(),
      },
    },
    frame: { position: centre, rotation: turn },
  };
  for (const side of ["left", "right"] as const satisfies readonly AutoMovieHumanSide[]) {
    const wrist: IAutoMovieMotionHumanHand.IWrist = HumanGraspHand.prepare(
      body,
      side,
    )(
      {
        point: centre,
        approach: { x: 0, y: 0, z: 1 },
        axis: { x: 1, y: 0, z: 0 },
        width: 2 * RADIUS,
      },
      HumanGraspHand.oblique(body, side),
    );
    const closed = HumanGrip.close(body, side, "power", wrist, [rail]);
    TestValidator.predicate(
      `${side}: no closing digit ends inside the rail`,
      Object.values(closed.gaps).every(
        (gap: number | undefined): boolean => gap === undefined || gap >= -1e-6,
      ),
    );
    // The closed hand, read at rest and carried onto the grasp's wrist.
    const bones = poseBones(body, {
      skeleton: body.skeleton.id,
      root: null,
      joints: Object.entries(closed.joints).map(([bone, angles]) => ({
        bone: bone as never,
        flexion: angles![0],
        abduction: angles![1],
        twist: angles![2],
      })),
    });
    const hand = bones.get(`${side}Hand`)!;
    const carry: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      wrist.rotation,
      AutoMovieEngineQuaternion.inverse(hand.worldRotation),
    );
    for (const pad of ["indexPad", "middlePad"] as const) {
      const point: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        wrist.point,
        AutoMovieEngineQuaternion.rotateVector(
          carry,
          AutoMovieEngineVector3.subtract(
            HumanHand.frame(body, bones, side, pad).point,
            hand.worldPosition,
          ),
        ),
      );
      const along: number = point.x - centre.x;
      const surface: number =
        Math.hypot(
          point.y - centre.y,
          point.z - centre.z,
          Math.max(0, Math.abs(along) - HALF_LENGTH),
        ) - RADIUS;
      TestValidator.predicate(
        `${side}: the ${pad} lies on the rail`,
        Math.abs(surface) <= PAD,
      );
    }
  }
}

/** The rail's radius, metres: an 18 mm round handle. */
const RADIUS: number = 0.018;

/** Half the rail's core length, metres. */
const HALF_LENGTH: number = 0.11;

/** The pad tolerance a shared carry holds a rail grip to, metres. */
const PAD: number = 0.004;
