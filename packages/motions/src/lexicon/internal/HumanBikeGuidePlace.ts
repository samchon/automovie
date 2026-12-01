import { AutoMovieEngineQuaternion, AutoMovieEngineVector3, AutoMovieEngineMotionSampling } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { prepareHumanBikeGuideStance } from "./HumanBikeGuideStance";
import type { IHumanBikeGuidePrint } from "./IHumanBikeGuidePrint";

/*
 * Where a foot is at a second. On its print the ball stays put while, over the
 * second half of the stance, the heel rises about it to `ROCKER` degrees by
 * lift-off (Perry's forefoot rocker); between prints the foot swings from that
 * lifted pose to the next print with a clearance pulse.
 */
export function prepareHumanBikeGuidePlace(
  prints: readonly IHumanBikeGuidePrint[],
  ball: IAutoMovieVector3,
): (t: number) => IHumanBikeGuidePrint {
  const stances: ((t: number) => IHumanBikeGuidePrint)[] = prints.map(
    (print: IHumanBikeGuidePrint): ((t: number) => IHumanBikeGuidePrint) =>
      prepareHumanBikeGuideStance(print, ball),
  );
  // The pose each swing leaves from: its print at its own lift-off.
  const lifted: IHumanBikeGuidePrint[] = prints.map(
    (print: IHumanBikeGuidePrint, i: number): IHumanBikeGuidePrint =>
      stances[i]!(print.lift),
  );
  return (t: number): IHumanBikeGuidePrint => {
    for (let i: number = 0; i < prints.length; ++i) {
      const now: IHumanBikeGuidePrint = prints[i]!;
      const next: IHumanBikeGuidePrint | undefined = prints[i + 1];
      if (next === undefined || t <= now.lift) return stances[i]!(t);
      if (t < next.land) {
        const from: IHumanBikeGuidePrint = lifted[i]!;
        const u: number = AutoMovieEngineMotionSampling.minimumJerkShare(
          (t - now.lift) / (next.land - now.lift),
        );
        const ankle: IAutoMovieVector3 = AutoMovieEngineVector3.lerp(
          from.ankle,
          next.ankle,
          u,
        );
        return {
          land: Infinity,
          lift: -Infinity,
          ankle: {
            ...ankle,
            y: ankle.y + CLEARANCE * Math.sin(Math.PI * u) ** 2,
          },
          rotation: AutoMovieEngineQuaternion.slerp(
            from.rotation,
            next.rotation,
            u,
          ),
        };
      }
    }
    return stances[prints.length - 1]!(t);
  };
}

/*
 * Toe clearance at mid-swing, metres: provisional for a hurried walk.
 */
const CLEARANCE: number = 0.06;
