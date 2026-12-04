import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_TRUNK_POSE_HIP_FLEXION } from "../../compose/internal/HUMAN_TRUNK_POSE_HIP_FLEXION";

/*
 * The most the pelvis may tilt forward before a planted leg's hip flexion
 * passes `HIP_FLEXION`: each thigh's angle from vertical, with the knee
 * bending forward, from the law of cosines on the hip-to-ankle distance,
 * subtracted from that limit. Squatting and sitting fold the thighs, so the
 * trunk's inclination then comes more from the spine than from the pelvis, as
 * it does when the hips are already flexed.
 * Parameter body: The body.
 * Returns: The reader of the degrees, at least 0, from the rig origin with the
 * pelvis level, world metres, the heading, degrees, and the planted ankles,
 * world metres.
 */
export function prepareHumanTrunkPosePelvisLimit(
  body: Pick<IAutoMovieMotionHumanBody, "rest"> & {
    measure: Pick<IAutoMovieMotionHumanBody["measure"], "thigh" | "shank">;
  },
): (
  root: IAutoMovieVector3,
  yaw: number,
  ankles: Record<AutoMovieHumanSide, IAutoMovieVector3>,
) => number {
  const { thigh, shank }: Pick<
    IAutoMovieMotionHumanBody["measure"],
    "thigh" | "shank"
  > = body.measure;
  const longest: number = thigh + shank;
  function prepareThigh(
    rest: IAutoMovieVector3,
  ): (
    root: IAutoMovieVector3,
    forwardX: number,
    forwardZ: number,
    ankle: IAutoMovieVector3,
  ) => number {
    return (
      root: IAutoMovieVector3,
      forwardX: number,
      forwardZ: number,
      ankle: IAutoMovieVector3,
    ): number => {
      const hipX: number = root.x + rest.x * forwardZ + rest.z * forwardX;
      const hipY: number = root.y + rest.y;
      const hipZ: number = root.z - rest.x * forwardX + rest.z * forwardZ;
      const d: number = Math.min(
        longest,
        Math.hypot(ankle.x - hipX, ankle.y - hipY, ankle.z - hipZ),
      );
      const opening: number = Math.acos(
        Math.max(
          -1,
          Math.min(
            1,
            (thigh * thigh + d * d - shank * shank) / (2 * thigh * d),
          ),
        ),
      );
      const along: number =
        (ankle.x - hipX) * forwardX + (ankle.z - hipZ) * forwardZ;
      const toward: number = Math.atan2(along, hipY - ankle.y);
      return ((toward + opening) * 180) / Math.PI;
    };
  }
  const left: ReturnType<typeof prepareThigh> = prepareThigh(
    body.rest[AutoMovieEngineBoneIndex.leftUpperLeg]!,
  );
  const right: ReturnType<typeof prepareThigh> = prepareThigh(
    body.rest[AutoMovieEngineBoneIndex.rightUpperLeg]!,
  );
  return (
    root: IAutoMovieVector3,
    yaw: number,
    ankles: Record<AutoMovieHumanSide, IAutoMovieVector3>,
  ): number => {
    const turn: number = (yaw * Math.PI) / 180;
    const forwardX: number = Math.sin(turn);
    const forwardZ: number = Math.cos(turn);
    const thighs: number = Math.max(
      Math.max(0, left(root, forwardX, forwardZ, ankles.left)),
      right(root, forwardX, forwardZ, ankles.right),
    );
    return Math.max(0, HUMAN_TRUNK_POSE_HIP_FLEXION - thighs);
  };
}
