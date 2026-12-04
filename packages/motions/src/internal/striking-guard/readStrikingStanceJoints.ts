import type { AutoMovieHumanoidBone, IAutoMovieMotionHumanPosture } from "@automovie/interface";
import { readStrikingFingerCurl } from "../striking-body/readStrikingFingerCurl";

/** Keep the entry's neck turn and bend while reading the staged chin and hand angles. */
export function readStrikingStanceJoints(
  entry?: IAutoMovieMotionHumanPosture["joints"],
): Partial<Record<AutoMovieHumanoidBone, readonly [number, number, number]>> {
  return {
    neck: [12, entry?.neck?.[1] ?? 0, entry?.neck?.[2] ?? 0],
    ...readStrikingFingerCurl("left"),
    ...readStrikingFingerCurl("right"),
  };
}
