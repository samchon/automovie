import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanFramePoint } from "../reference-frames/prepareHumanFramePoint";
import { measureStrikingReach } from "../striking-reach/measureStrikingReach";
import { STRIKING_GUARD_KNEE_FLEXION } from "./STRIKING_GUARD_KNEE_FLEXION";

/** Read the lowest supported pelvis height from the prepared leg lengths and placed ankles. */
export function prepareStrikingStanceSink(
  body: Pick<IAutoMovieMotionHumanBody, "rest"> & {
    measure: Pick<IAutoMovieMotionHumanBody["measure"], "thigh" | "shank">;
  },
  flexion: number = STRIKING_GUARD_KNEE_FLEXION,
): (
  root: IAutoMovieVector3,
  yaw: number,
  ankles: Record<AutoMovieHumanSide, IAutoMovieVector3>,
) => number {
  const span: number = measureStrikingReach(
    body.measure.thigh,
    body.measure.shank,
    flexion,
  );
  const leftHip: IAutoMovieVector3 =
    body.rest[AutoMovieEngineBoneIndex.leftUpperLeg]!;
  const rightHip: IAutoMovieVector3 =
    body.rest[AutoMovieEngineBoneIndex.rightUpperLeg]!;
  return (
    root: IAutoMovieVector3,
    yaw: number,
    ankles: Record<AutoMovieHumanSide, IAutoMovieVector3>,
  ): number => {
    let lowest: number = 0;
    // The root's frame of this moment, both hips read in it.
    const place: ReturnType<typeof prepareHumanFramePoint> =
      prepareHumanFramePoint({ origin: { ...root, y: 0 }, yaw });
    for (const [side, rest] of [
      ["left", leftHip],
      ["right", rightHip],
    ] as const) {
      const hip: IAutoMovieVector3 = place(rest);
      const dx: number = hip.x - ankles[side].x;
      const dz: number = hip.z - ankles[side].z;
      const vertical: number = Math.sqrt(
        Math.max(0, span * span - dx * dx - dz * dz),
      );
      lowest = Math.min(lowest, ankles[side].y + vertical - hip.y);
    }
    return lowest;
  };
}
