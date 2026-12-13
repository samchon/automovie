import type {
  AutoMovieHumanLimb,
  IAutoMovieMotionHumanActionContext,
} from "@automovie/interface";

import type { IHold } from "./prepare-human-limb-beneath/IHold";

/** Select the limb's authored windows without resolving any target frame. */
export function prepareHumanLimbHolds(
  context: IAutoMovieMotionHumanActionContext,
  limb: AutoMovieHumanLimb,
): readonly IHold[] {
  const holds: IHold[] = [];
  for (const part of context.beneath ?? [])
    for (const track of part.tracks) {
      if (track.type === "posture" && track.channels.includes(limb))
        holds.push({
          track,
          held: (t: number): boolean =>
            track.start <= t && t < track.end && track.read(t).limbs[limb] !== undefined,
        });
      else if (track.type === "limb" && track.limb === limb)
        holds.push({
          track,
          held: (t: number): boolean => track.start <= t && t < track.end,
        });
    }
  return holds;
}
