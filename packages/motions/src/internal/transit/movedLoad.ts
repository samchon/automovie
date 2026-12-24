import type {
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import type { passage } from "./passage";

/**
 * Bring a load from pose to pose while the feet and the knees go along.
 *
 * Each pose is reached at the instant of its own name.
 *
 * @param moves The poses in order, with the foot that steps on the way to each.
 * @param from The instant the first move starts.
 * @param settle Seconds after the last pose.
 */
export function movedLoad(
  moves: readonly movedLoad.IMove[],
  from: string,
  settle: number,
): movedLoad.IMoved {
  const phases: IAutoMovieMotionHumanPhases.IPhase<string>[] = [];
  const steps: IAutoMovieMotionHumanBase.IFootfall<string>[] = [];
  const sink: IAutoMovieMotionHumanBase.ISink<string>[] = [];
  let before: string = from;
  for (const { name, seconds, foot, squat = 0 } of moves) {
    phases.push({ name: before, length: seconds });
    if (foot !== undefined)
      steps.push({ side: foot.side, point: foot.point ?? "sole", target: foot.to, leave: before, time: name });
    sink.push({ time: name, depth: { shares: { thigh: squat } } });
    before = name;
  }
  phases.push({ name: before, length: settle });
  return {
    phases,
    steps,
    sink,
    path: moves.map(({ name, pose }) => ({ time: name, pose })),
  };
}

/** Companion types of {@link movedLoad}. */
export namespace movedLoad {
  export interface IMove {
    /** The instant the load is there. */
    readonly name: string;

    /** Seconds of the way to it. @exclusiveMinimum 0 */
    readonly seconds: number;

    /** Where the load's origin is then and how it is turned, in the world or from another frame. */
    readonly pose: IAutoMovieMotionHumanCustody.IKey["pose"];

    /** The foot that steps on this way; both stay when absent. */
    readonly foot?: passage.IStep & {
      /** What of the sole bears; all of it when absent. */
      readonly point?: IAutoMovieMotionHumanBase.IFootfall["point"];
    };

    /** How far the hips are lowered at the pose, in thigh lengths; 0 when absent. @minimum 0 */
    readonly squat?: number;
  }

  export interface IMoved {
    readonly phases: readonly IAutoMovieMotionHumanPhases.IPhase<string>[];
    readonly steps: readonly IAutoMovieMotionHumanBase.IFootfall<string>[];
    readonly sink: readonly IAutoMovieMotionHumanBase.ISink<string>[];
    readonly path: readonly IAutoMovieMotionHumanCustody.IKey<string>[];
  }
}
