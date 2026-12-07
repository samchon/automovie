import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedTrack,
} from "@automovie/interface";

import type { IPrepareHumanWarpRootHeldLimb as IHeldLimb } from "./IPrepareHumanWarpRootHeldLimb";
import { prepareHumanWarpRootPostureLimbs as postureLimbs } from "./prepareHumanWarpRootPostureLimbs";

/**
 * The limbs the parts beneath hold in the world past a window's start: by a
 * limb track that rides no input, or by a posture's goal that rides no bone.
 */
export function prepareHumanWarpRootHeldLimbs(
  context: IAutoMovieMotionHumanActionContext,
  start: number,
  end: number,
): IHeldLimb[] {
  return (context.beneath ?? []).flatMap(
    ({ tracks }: IAutoMovieMotionHumanPreparedPart): IHeldLimb[] =>
      tracks.flatMap((track: IAutoMovieMotionHumanPreparedTrack): IHeldLimb[] =>
        track.end <= start || track.start >= end
          ? []
          : track.type === "limb" &&
              track.input === undefined &&
              track.on === undefined
            ? [
                {
                  limb: track.limb,
                  start: track.start,
                  end: track.end,
                },
              ]
            : track.type === "posture"
              ? postureLimbs(track, start, end)
              : [],
      ),
  );
}
