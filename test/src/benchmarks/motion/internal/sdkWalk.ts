import type {
  IAutoMovieFrameReference,
  IAutoMovieInstantReference,
  IAutoMovieStagingGroup,
} from "@automovie/interface";
import { AutoMovieMotionWalk } from "@automovie/motions";

import type { sdkStage } from "./sdkStage";

/**
 * Declare a flat walk using pure animator {@link AutoMovieMotionWalk.flat}.
 *
 * Emits a declarative `phasePose` group with zero balance, mass-over-sole, or
 * physics requirements. The general engine resolves stride scaling, beat timing,
 * moving or stationary support tracking, pelvis reach ceiling, and closed-form
 * two-bone leg IK against the actual rig.
 */
export function sdkWalk(props: sdkWalk.IProps): IAutoMovieStagingGroup {
  const { id, person, from, metres, steps, seconds, duration, support, lift } = props;
  const totalDuration: number = duration ?? steps * seconds + SETTLE_SECONDS;
  return AutoMovieMotionWalk.flat({
    id,
    from,
    body: person,
    distance: metres,
    steps,
    duration: totalDuration,
    ...(support !== undefined ? { support } : {}),
    ...(lift !== undefined ? { lift } : {}),
  });
}

/** What a walk is told. */
export declare namespace sdkWalk {
  /** Who walks, how far, in how many steps, and over what duration. */
  export interface IProps {
    readonly id: string;
    readonly person: string;

    /** When the walk begins. The person stands still until then. */
    readonly from: IAutoMovieInstantReference;

    /** Where the person stands at the start. */
    readonly at: sdkStage.ISpot;

    /** Length of the walk along the starting heading in metres. */
    readonly metres: number;

    /** Number of steps including the closing step, at least 1. */
    readonly steps: number;

    /** Seconds per step used to derive duration when {@link duration} is absent. */
    readonly seconds: number;

    /** Optional total walk duration in seconds including settling. */
    readonly duration?: number;

    /** Optional moving or stationary support reference frame. */
    readonly support?: IAutoMovieFrameReference;

    /** Optional swing clearance height in metres. */
    readonly lift?: number;

    /** Target position tolerance in metres retained for benchmark assertions. */
    readonly within: number;
  }
}

/** Default settling seconds appended after the step beats when duration is derived from step time. */
const SETTLE_SECONDS: number = 0.3;
