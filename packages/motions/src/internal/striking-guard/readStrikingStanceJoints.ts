import type { AutoMovieHumanoidBone, IAutoMovieMotionHumanPosture } from "@automovie/interface";
import { StrikingBody } from "../../striking/internal/StrikingBody";

/** Keep the entry's neck turn and bend while reading the staged chin and hand angles. */
export function readStrikingStanceJoints(
  entry?: IAutoMovieMotionHumanPosture["joints"],
): Partial<Record<AutoMovieHumanoidBone, readonly [number, number, number]>> {
  return {
    neck: [12, entry?.neck?.[1] ?? 0, entry?.neck?.[2] ?? 0],
    ...StrikingBody.curl("left"),
    ...StrikingBody.curl("right"),
  };
}
