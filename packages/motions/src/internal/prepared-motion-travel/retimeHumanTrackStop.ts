import type {
  IAutoMovieMotionHumanPreparedPosture,
  IAutoMovieMotionWeaponContact,
} from "@automovie/interface";

import type { IHumanRetiming } from "../action-admission/IHumanRetiming";
import { retimeHumanTrackReads as retimeReads } from "./retimeHumanTrackReads";

/**
 * A posture's readers under its stops, read at the second it stands for.
 */
export function retimeHumanTrackStop(
  { stop }: IAutoMovieMotionHumanPreparedPosture,
  retiming: IHumanRetiming,
): Pick<IAutoMovieMotionHumanPreparedPosture, "stop"> {
  return stop === undefined
    ? {}
    : {
        stop: (
          contacts: readonly IAutoMovieMotionWeaponContact[],
        ): IAutoMovieMotionHumanPreparedPosture.IReads =>
          retimeReads(stop(contacts), retiming),
      };
}
