import { AutoMovieEngineQuaternion, AutoMovieEngineVector3, AutoMovieEngineMotionSampling } from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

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
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  // The swing each print leaves by, to the next print, from the pose it
  // leaves from.
  const swings: {
    ankle: (u: number) => IAutoMovieVector3;
    rotation: (u: number) => IAutoMovieQuaternion;
  }[] = prints.slice(0, -1).map(
    (
      _print: IHumanBikeGuidePrint,
      i: number,
    ): {
      ankle: (u: number) => IAutoMovieVector3;
      rotation: (u: number) => IAutoMovieQuaternion;
    } => ({
      ankle: AutoMovieEngineVector3.prepareLerp(
        lifted[i]!.ankle,
        prints[i + 1]!.ankle,
      ),
      rotation: AutoMovieEngineQuaternion.prepareSlerp(
        lifted[i]!.rotation,
        prints[i + 1]!.rotation,
      ),
    }),
  );
  return (t: number): IHumanBikeGuidePrint => {
    for (let i: number = 0; i < prints.length; ++i) {
      const now: IHumanBikeGuidePrint = prints[i]!;
      const next: IHumanBikeGuidePrint | undefined = prints[i + 1];
      if (next === undefined || t < now.lift) return stances[i]!(t);
      if (t < next.land) {
        const u: number = share((t - now.lift) / (next.land - now.lift));
        const ankle: IAutoMovieVector3 = swings[i]!.ankle(u);
        return {
          land: Infinity,
          lift: -Infinity,
          ankle: {
            ...ankle,
            y: ankle.y + CLEARANCE * Math.sin(Math.PI * u) ** 2,
          },
          rotation: swings[i]!.rotation(u),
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
