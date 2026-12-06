import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionManner,
} from "@automovie/interface";

/** The entry, water plane, posture and clock of a crawl or a tread. */
export interface ISurfaceSwimCycleProps {
  entry: IAutoMovieMotionHumanPosture;
  water: number;
  prone: boolean;
  stationary?: boolean;
  cycles: number;
  modifiers: IAutoMovieMotionManner.IModifiers;
}
