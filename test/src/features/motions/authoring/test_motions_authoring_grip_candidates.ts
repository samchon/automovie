import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieCurlChainUntilContact,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGrasp,
  IAutoMovieMotionHumanHand,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import type { IHumanGripCandidatesClosed } from "../../../../../packages/motions/src/compose/internal/IHumanGripCandidatesClosed";
import type { IHumanGripCandidatesFamily } from "../../../../../packages/motions/src/compose/internal/IHumanGripCandidatesFamily";
import { prepareHumanGripCandidatesOf } from "../../../../../packages/motions/src/compose/internal/prepareHumanGripCandidatesOf";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { vclose } from "../../internal/vclose";

/**
 * A capsule offered to a power grip must clear the knuckles at closure.
 *
 * Scenarios:
 *
 * 1. On both hands of two bodies, a capsule below the palm is admitted. Its
 *    point and axis in the neutral wrist frame agree with the measured offset
 *    and bar axis. Repeating the closure produces identical results.
 * 2. Moving the capsule through the knuckles makes the same grip inadmissible.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the turns, the tilts and their mirror, the admission, the line and determinism.
 * @evidence contracts/development/testing.md#behavioral-verification Draws the family for stored bodies and closes their hands on a capsule bar.
 * @evidence contracts/development/testing.md#independent-expectations The turns and tilts are the stated grids; the line in the rest frame is the inverse hand rotation applied to the bar's offset and axis, an identity at rest; a bar placed inside the fingers leaves a closing digit inside it.
 */
export async function test_motions_authoring_grip_candidates(): Promise<void> {
  for (const name of ["m-average", "f-small"] as const) {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody(name);
    for (const side of ["left", "right"] as const) {
      const wrist: IAutoMovieMotionHumanHand.IWrist = {
        point: { x: side === "left" ? 0.7 : -0.7, y: 1.4, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      };
      const below: IAutoMovieMotionHumanGrasp.ITarget = target(wrist.point, {
        x: side === "left" ? 0.05 : -0.05,
        y: -0.035,
        z: 0,
      });
      const family: IHumanGripCandidatesFamily =
        prepareHumanGripCandidatesOf(body, {
          target: below,
          side,
          grip: "power",
          symmetry: "round",
        });
      const closed: IHumanGripCandidatesClosed | null =
        family.closed(wrist);
      TestValidator.predicate(
        `${name} ${side}: a bar under the palm is admitted, its line in the rest frame`,
        closed !== null &&
          vclose(
            closed.line.point,
            AutoMovieEngineVector3.subtract(below.point, wrist.point),
            EPSILON,
          ) &&
          vclose(closed.line.axis, below.axis, EPSILON),
      );
      TestValidator.predicate(
        `${name} ${side}: deterministic`,
        JSON.stringify(family.closed(wrist)) === JSON.stringify(closed),
      );
      const through: IAutoMovieMotionHumanGrasp.ITarget = target(wrist.point, {
        x: side === "left" ? 0.11 : -0.11,
        y: 0,
        z: 0,
      });
      TestValidator.predicate(
        `${name} ${side}: a bar through the knuckles is refused`,
        prepareHumanGripCandidatesOf(body, {
          target: through,
          side,
          grip: "power",
          symmetry: "round",
        }).closed(wrist) === null,
      );
    }
  }
}

/* A 16 mm capsule bar along world Z at an offset from the wrist. */
function target(
  wrist: IAutoMovieVector3,
  offset: IAutoMovieVector3,
): IAutoMovieMotionHumanGrasp.ITarget {
  const point: IAutoMovieVector3 = AutoMovieEngineVector3.add(wrist, offset);
  const along: IAutoMovieQuaternion = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(
    90,
  );
  const bar: IAutoMovieCurlChainUntilContact.ICollider = {
    shape: {
      id: "bar",
      kind: "capsule",
      material: "steel",
      radius: 0.016,
      halfLength: 0.12,
      transform: {
        position: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
    },
    frame: { position: point, rotation: along },
  };
  return {
    point,
    approach: { x: 0, y: 1, z: 0 },
    axis: { x: 0, y: 0, z: 1 },
    grip: "power",
    width: 0.032,
    colliders: [bar],
  };
}

/* Rounding, degrees or metres. */
const EPSILON: number = 1e-9;
