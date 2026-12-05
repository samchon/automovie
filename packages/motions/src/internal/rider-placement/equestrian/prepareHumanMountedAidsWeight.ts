import { AutoMovieEngineMotionSampling } from "@automovie/engine";
import type { IHumanMountedAidsGiven } from "./IHumanMountedAidsGiven";
import { HUMAN_MOUNTED_AIDS_RELEASE } from "./HUMAN_MOUNTED_AIDS_RELEASE";
import { HUMAN_MOUNTED_AIDS_RISE } from "./HUMAN_MOUNTED_AIDS_RISE";

/**
 * How far an aid is given at a second: rising for up to `RISE` from its onset,
 * full until its transition, released over `RELEASE`.
 * Parameter aid: The aid.
 * Returns: A reader of local seconds, giving the weight, 0 to 1.
 */
export function prepareHumanMountedAidsWeight(aid: IHumanMountedAidsGiven): (t: number) => number {
  const released: number = aid.time + HUMAN_MOUNTED_AIDS_RELEASE;
  const rise: number = Math.min(HUMAN_MOUNTED_AIDS_RISE, aid.time - aid.onset);
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  return (t: number): number => {
    if (!(aid.onset <= t && t < released)) return 0;
    if (t < aid.time) return share(Math.min(1, (t - aid.onset) / rise));
    return share(1 - (t - aid.time) / HUMAN_MOUNTED_AIDS_RELEASE);
  };
}
