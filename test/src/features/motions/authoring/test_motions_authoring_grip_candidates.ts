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

import { HUMAN_GRIP_CANDIDATES_TURNS } from "../../../../../packages/motions/src/compose/internal/HUMAN_GRIP_CANDIDATES_TURNS";
import { humanGripCandidatesOblique } from "../../../../../packages/motions/src/compose/internal/humanGripCandidatesOblique";
import { humanGripCandidatesOf } from "../../../../../packages/motions/src/compose/internal/humanGripCandidatesOf";
import { humanGripCandidatesTilts } from "../../../../../packages/motions/src/compose/internal/humanGripCandidatesTilts";
import type { IHumanGripCandidatesClosed } from "../../../../../packages/motions/src/compose/internal/IHumanGripCandidatesClosed";
import type { IHumanGripCandidatesFamily } from "../../../../../packages/motions/src/compose/internal/IHumanGripCandidatesFamily";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";

/**
 * The grasp candidates of a round power grip: every turn, the tilts up to the
 * palm's diagonal, and a closure that admits only a hand ending clear of the
 * object and reports the bar's line in the hand's rest frame.
 *
 * Scenarios:
 *
 * 1. A round part gives 24 turns 15 degrees apart from -180; a half-symmetric
 *    one 0 and 180; any other 0.
 * 2. A round power grip's tilts run from 0 to the hand's diagonal in steps of
 *    at most 15 degrees, the right hand's the left hand's mirrored; a hook
 *    grip is not tilted.
 * 3. Over two bodies, a bar laid across the rest hand's palm is admitted, its
 *    line the bar's axis and point carried into the hand's rest frame; the
 *    same bar driven through the hand's knuckles is not.
 * 4. The same call twice gives the same family.
 * 5. A straight bar (a declared length) keeps the declared end's tilts first
 *    and the other end's, each turned by 180 degrees, apart for a search that
 *    finds none of the first admitted; a part with no length has no other end.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the turns, the tilts and their mirror, the admission, the line and determinism.
 * @evidence contracts/development/testing.md#behavioral-verification Draws the family for stored bodies and closes their hands on a capsule bar.
 * @evidence contracts/development/testing.md#independent-expectations The turns and tilts are the stated grids; the line in the rest frame is the inverse hand rotation applied to the bar's offset and axis, an identity at rest; a bar placed inside the fingers leaves a closing digit inside it.
 */
export async function test_motions_authoring_grip_candidates(): Promise<void> {
  TestValidator.predicate(
    "round, half and none turns",
    HUMAN_GRIP_CANDIDATES_TURNS.round.length === 24 &&
      HUMAN_GRIP_CANDIDATES_TURNS.round[0] === -180 &&
      HUMAN_GRIP_CANDIDATES_TURNS.round[1] === -165 &&
      JSON.stringify(HUMAN_GRIP_CANDIDATES_TURNS.half) ===
        JSON.stringify([0, 180]) &&
      JSON.stringify(HUMAN_GRIP_CANDIDATES_TURNS.none) ===
        JSON.stringify([0]),
  );
  for (const name of ["m-average", "f-small"] as const) {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody(name);
    const left: number[] = humanGripCandidatesTilts(body, "left");
    const right: number[] = humanGripCandidatesTilts(body, "right");
    const diagonal: number = humanGripCandidatesOblique(body, "left");
    TestValidator.predicate(
      `${name}: the tilts run from 0 to the diagonal (${diagonal.toFixed(1)} degrees), mirrored`,
      left[0] === 0 &&
        nclose(left[left.length - 1]!, diagonal, EPSILON) &&
        left.every(
          (t: number, i: number): boolean =>
            i === 0 || Math.abs(t - left[i - 1]!) <= 15 + EPSILON,
        ) &&
        left.length === right.length &&
        left.every((t: number, i: number): boolean => nclose(right[i]!, -t, EPSILON)),
    );

    for (const side of ["left", "right"] as const) {
      const wrist: IAutoMovieMotionHumanHand.IWrist = {
        point: { x: side === "left" ? 0.7 : -0.7, y: 1.4, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      };
      const hook: IAutoMovieMotionHumanGrasp.ITarget = target(
        wrist.point,
        { x: 0, y: -0.035, z: 0.0 },
      );
      TestValidator.predicate(
        `${name} ${side}: a hook grip is not tilted`,
        JSON.stringify(
          humanGripCandidatesOf(body, {
            target: hook,
            side,
            grip: "hook",
            symmetry: "round",
          }).tilts,
        ) === JSON.stringify([0]),
      );
      const below: IAutoMovieMotionHumanGrasp.ITarget = target(wrist.point, {
        x: side === "left" ? 0.05 : -0.05,
        y: -0.035,
        z: 0,
      });
      const family: IHumanGripCandidatesFamily =
        humanGripCandidatesOf(body, {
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
      const bar: IHumanGripCandidatesFamily =
        humanGripCandidatesOf(body, {
          target: below,
          side,
          grip: "power",
          symmetry: "round",
          length: 0.3,
        });
      TestValidator.predicate(
        `${name} ${side}: a straight bar keeps its declared end first, the other end apart`,
        JSON.stringify(bar.tilts) ===
          JSON.stringify(humanGripCandidatesTilts(body, side)) &&
          bar.other.length === bar.tilts.length &&
          bar.other.every((t: number, i: number): boolean =>
            nclose(t, bar.tilts[i]! + 180, EPSILON),
          ) &&
          family.other.length === 0,
      );
      TestValidator.predicate(
        `${name} ${side}: a bar through the knuckles is refused`,
        humanGripCandidatesOf(body, {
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
  const along: IAutoMovieQuaternion = AutoMovieEngineQuaternion.fromAxisAngle(
    { x: 1, y: 0, z: 0 },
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
