import type {
  IAutoMovieMotionHumanPrepared,
  IAutoMovieQuaternion,
} from "@automovie/interface";

/** Share the cue lookup and fixture orientation across workout tests. */
export namespace workoutTemplatePlanFixtures {
  /** Read the first named cue in action seconds, or -1 if it is absent. */
  export function time(plan: IAutoMovieMotionHumanPrepared, name: string): number {
    return plan.events.find((event) => event.name === name)?.time ?? -1;
  }

  /** Keep prop and attachment axes aligned with their parent frames. */
  export const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
}
