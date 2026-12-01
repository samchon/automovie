import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";
import { humanBendSearchStrained } from "../../../../../packages/motions/src/compose/internal/humanBendSearchStrained";
import { searchHumanBendSearch } from "../../../../../packages/motions/src/compose/internal/searchHumanBendSearch";
import type { IHumanBendSearchCandidate } from "../../../../../packages/motions/src/compose/internal/IHumanBendSearchCandidate";
import { poseBones } from "../../../../../packages/motions/src/posture/internal/poseBones";
import { resolveHumanPosture } from "../../../../../packages/motions/src/posture/internal/resolveHumanPosture";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { standPosture } from "../../../../../packages/motions/src/compose/locomotion/stand";

/**
 * The elbow search reads the forearm the fit places
 * (`motionHumanBendSweep`): with a hand rotation, the forearm whose clearance
 * the search reads carries the twist the engine's fit gives it, so the place
 * the search admits is judged on the pose the fit produces.
 *
 * Scenarios, an average man in the quiet stance, his right hand sent to a grid
 * of points about the shoulder under several rotations:
 *
 * 1. Wherever the search admits a place and the fit, told that place
 *    (`elbow: "placed"`), puts the elbow there, the fitted forearm's world
 *    rotation is the one the search read, to a microradian.
 * 2. The grid holds such cases, so the comparison is not vacuous.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the stance, the hand grid and the forearm rotation compared.
 * @evidence contracts/development/testing.md#behavioral-verification Runs the elbow search and the posture fit on a stored body and reads the fitted bones.
 * @evidence contracts/development/testing.md#independent-expectations The fit and the search compose the same forearm from the same elbow and hand rotation, so the two rotations must coincide.
 */
export async function test_motions_compose_bend_fitted_forearm(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const standing: IAutoMovieMotionHumanPosture = standPosture(
    body,
    { x: 0, y: 0, z: 0 },
    0,
  );
  const shoulder: IAutoMovieVector3 = poseBones(
    body,
    resolveHumanPosture(body, standing).pose,
  ).get("rightUpperArm")!.worldPosition;
  let compared: number = 0;
  let worst: number = 0;
  for (const offset of OFFSETS)
    for (const rotation of ROTATIONS) {
      const point: IAutoMovieVector3 = {
        x: shoulder.x + offset[0],
        y: shoulder.y + offset[1],
        z: shoulder.z + offset[2],
      };
      const found: IHumanBendSearchCandidate | string =
        searchHumanBendSearch(
          { body, posture: standing, side: "right", point, rotation },
          () => humanBendSearchStrained,
        );
      if (typeof found === "string" || found.overshoot !== 0) continue;
      const bones: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> =
        poseBones(
          body,
          resolveHumanPosture(body, {
            ...standing,
            limbs: {
              ...standing.limbs,
              rightArm: { point, rotation, bend: found.elbow, elbow: "placed" },
            },
          }).pose,
        );
      const elbow: IAutoMovieVector3 =
        bones.get("rightLowerArm")!.worldPosition;
      if (
        Math.hypot(
          elbow.x - found.elbow.x,
          elbow.y - found.elbow.y,
          elbow.z - found.elbow.z,
        ) > 1e-3
      )
        continue;
      ++compared;
      worst = Math.max(
        worst,
        AutoMovieEngineQuaternion.angle(
          AutoMovieEngineQuaternion.normalize(
            bones.get("rightLowerArm")!.worldRotation,
          ),
          AutoMovieEngineQuaternion.normalize(found.forearm),
        ),
      );
    }
  TestValidator.predicate(
    "the fitted forearm is the forearm the search read",
    worst <= 1e-6,
  );
  TestValidator.predicate(
    "the grid holds places the fit takes",
    compared > 0,
  );
}

/** Wrist offsets from the right shoulder, world metres. */
const OFFSETS: readonly (readonly [number, number, number])[] = [
  [-0.25, -0.3, 0.25],
  [-0.1, -0.35, 0.3],
  [0, -0.2, 0.4],
  [0.1, -0.45, 0.2],
  [-0.3, -0.1, 0.3],
  [0, 0, 0.45],
];

/** Hand rotations from rest. */
const ROTATIONS: readonly IAutoMovieQuaternion[] = [
  AutoMovieEngineQuaternion.identity(),
  AutoMovieEngineQuaternion.fromAxisAngle({ x: 1, y: 0, z: 0 }, 60),
  AutoMovieEngineQuaternion.fromAxisAngle({ x: 0, y: 1, z: 0 }, 90),
  AutoMovieEngineQuaternion.fromAxisAngle({ x: 0, y: 0, z: 1 }, -45),
];
