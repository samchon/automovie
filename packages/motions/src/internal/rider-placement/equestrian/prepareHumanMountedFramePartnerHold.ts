import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieVector3,
} from "@automovie/interface";
import { HUMAN_MOUNTED_FRAME_SKIN } from "./HUMAN_MOUNTED_FRAME_SKIN";

/**
 * Where a hand holds a partner's bone: on the partner's body surface, out
 * from the partner's hips through the bone, level, by the thigh's radius and
 * the palm's thickness; the bone's joint itself where it stands over the
 * hips.
 * Parameter partner: The partner as the performance reads it.
 * Parameter bone: The bone held.
 * Returns: A reader of film seconds, giving world metres.
 */
export function prepareHumanMountedFramePartnerHold(
  partner: IAutoMovieMotionHumanPerformerReader,
  bone: AutoMovieHumanoidBone,
): (t: number) => IAutoMovieVector3 {
  const held: number = AutoMovieEngineBoneIndex[bone];
  const wanted: readonly AutoMovieHumanoidBone[] = [bone, "hips"];
  const readBones = partner.prepareBones(wanted);
  const clearance: number = partner.body.measure.thighRadius + HUMAN_MOUNTED_FRAME_SKIN;
  return (t: number): IAutoMovieVector3 => {
    const bones: ReturnType<typeof readBones> = readBones(t);
    const point: IAutoMovieVector3 = bones[held]!.worldPosition;
    const out: IAutoMovieVector3 = {
      ...AutoMovieEngineVector3.subtract(
        point,
        bones[AutoMovieEngineBoneIndex.hips]!.worldPosition,
      ),
      y: 0,
    };
    return AutoMovieEngineVector3.length(out) < 1e-6
      ? point
      : AutoMovieEngineVector3.add(
          point,
          AutoMovieEngineVector3.scale(
            AutoMovieEngineVector3.normalize(out),
            clearance,
          ),
        );
  };
}
