import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";
import { humanBendSearchStrained } from "../../../../../packages/motions/src/compose/internal/humanBendSearchStrained";
import { searchHumanBendSearch } from "../../../../../packages/motions/src/compose/internal/searchHumanBendSearch";
import type { IHumanBendSearchCandidate } from "../../../../../packages/motions/src/compose/internal/IHumanBendSearchCandidate";
import type { IHumanBendSearchScore } from "../../../../../packages/motions/src/compose/internal/IHumanBendSearchScore";
import { poseBones } from "../../../../../packages/motions/src/posture/internal/poseBones";
import { resolveHumanPosture } from "../../../../../packages/motions/src/posture/internal/resolveHumanPosture";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { standPosture } from "../../../../../packages/motions/src/compose/locomotion/stand";

/**
 * The elbow search reads a place's clearance only where its ranking can still
 * win (`motionHumanBendSweep`, `hingedSwivelAhead`), and chooses what reading
 * every place's clearance chooses.
 *
 * Scenarios, an average man in the quiet stance, both hands sent to a grid of
 * points about each shoulder, close to the trunk and away from it, under
 * several rotations:
 *
 * 1. The search ranked by strain with the overshoot passed on unread
 *    (`humanBendSearchStrained`) answers the same elbow place
 *    and overshoot as the same ranking with every overshoot read at once.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the hand grid and the two rankings compared.
 * @evidence contracts/development/testing.md#behavioral-verification Runs the elbow search on a stored body with a lazy and an eager ranking.
 * @evidence contracts/development/testing.md#independent-expectations The eager ranking reads each place's whole overshoot, so any difference would be a choice the lazy reading changed.
 */
export async function test_motions_compose_bend_lazy_clearance(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const standing: IAutoMovieMotionHumanPosture = standPosture(
    body,
    { x: 0, y: 0, z: 0 },
    0,
  );
  const bones = poseBones(body, resolveHumanPosture(body, standing).pose);
  let same: boolean = true;
  let compared: number = 0;
  for (const side of ["left", "right"] as const) {
    const shoulder: IAutoMovieVector3 = bones.get(
      `${side}UpperArm`,
    )!.worldPosition;
    const sign: number = side === "left" ? 1 : -1;
    for (const offset of OFFSETS)
      for (const rotation of ROTATIONS) {
        const point: IAutoMovieVector3 = {
          x: shoulder.x + sign * offset[0],
          y: shoulder.y + offset[1],
          z: shoulder.z + offset[2],
        };
        const props = { body, posture: standing, side, point, rotation };
        const lazy = searchHumanBendSearch(
          props,
          () => humanBendSearchStrained,
        );
        const eager = searchHumanBendSearch(
          props,
          () =>
            (
              candidate: IHumanBendSearchCandidate,
            ): IHumanBendSearchScore =>
              candidate.least === undefined
                ? { overshoot: candidate.overshoot, deviation: candidate.strain }
                : {
                    overshoot: candidate.overshoot,
                    deviation: candidate.least,
                    exact: (): number => candidate.strain,
                  },
        );
        if (typeof lazy === "string" || typeof eager === "string") {
          same &&= typeof lazy === typeof eager;
          continue;
        }
        ++compared;
        same &&=
          lazy.elbow.x === eager.elbow.x &&
          lazy.elbow.y === eager.elbow.y &&
          lazy.elbow.z === eager.elbow.z &&
          lazy.overshoot === eager.overshoot;
      }
  }
  TestValidator.predicate(
    "the lazy clearance chooses the place the eager one does",
    same && compared > 0,
  );
}

/** Wrist offsets from the shoulder, the first outward, world metres. */
const OFFSETS: readonly (readonly [number, number, number])[] = [
  [-0.25, -0.3, 0.25],
  [-0.15, -0.45, 0.15],
  [-0.3, -0.1, 0.3],
  [0.05, -0.55, 0.1],
  [0, 0, 0.45],
];

/** Hand rotations from rest. */
const ROTATIONS: readonly (IAutoMovieQuaternion | undefined)[] = [
  undefined,
  AutoMovieEngineQuaternion.fromAxisAngle({ x: 1, y: 0, z: 0 }, 60),
  AutoMovieEngineQuaternion.fromAxisAngle({ x: 0, y: 1, z: 0 }, 90),
];
