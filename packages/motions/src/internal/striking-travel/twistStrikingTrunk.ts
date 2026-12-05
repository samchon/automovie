import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

/** Add twist to the spine and chest while retaining their flexion and side bend. */
export function twistStrikingTrunk(
  joints: IAutoMovieMotionHumanPosture["joints"],
  degrees: number,
): Pick<IAutoMovieMotionHumanPosture["joints"], TrunkResult> {
  function twisted(
    angles: readonly [number, number, number] | undefined,
  ): [number, number, number] {
    return [angles?.[0] ?? 0, angles?.[1] ?? 0, (angles?.[2] ?? 0) + degrees];
  }
  return { spine: twisted(joints.spine), chest: twisted(joints.chest) };
}

type TrunkResult = "spine" | "chest";
