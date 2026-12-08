import type {
  AutoMovieHumanSide,
  IAutoMovieBodyMeasure,
} from "@automovie/interface";

import { HUMAN_POSTURE_KNEE } from "../../body-kinematics/HUMAN_POSTURE_KNEE";
import { prepareHumanRangeLimit } from "../../reach-range/prepareHumanRangeLimit";
import type { IBandBody as ISitPlaceBandBody } from "./IBandBody";

/**
 * The distances from a hip joint at which a leg places its ankle, metres: the
 * knee flexed to the range table's limit (`AutoMovieMotionHumanRange`) at the
 * near end, and at the far end the knee kept at the least flexion of a
 * planted leg (`HUMAN_POSTURE_KNEE`, Perry and Burnfield's knee at
 * initial contact), each by the law of cosines on the thigh and the shank.
 * Sitting, getting onto a high seat and getting off it place feet within this
 * one band.
 * Parameter body: The body.
 * Parameter side: The leg.
 * Returns: The least and the greatest distance.
 * When the range table gives the knee no flexion limit.
 */
export function band(
  body: ISitPlaceBandBody,
  side: AutoMovieHumanSide,
): readonly [number, number] {
  const m: Pick<IAutoMovieBodyMeasure, "thigh" | "shank"> = body.measure;
  const limit: number | null = prepareHumanRangeLimit(`${side}LowerLeg`)(
    "flexion",
  );
  if (limit === null) throw new Error(`${side}LowerLeg has no flexion limit`);
  function chord(flexion: number): number {
    return Math.sqrt(
      m.thigh * m.thigh +
        m.shank * m.shank +
        2 * m.thigh * m.shank * Math.cos((flexion * Math.PI) / 180),
    );
  }
  return [chord(limit), chord(HUMAN_POSTURE_KNEE)];
}
