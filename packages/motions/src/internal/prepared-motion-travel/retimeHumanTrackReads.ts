import type {
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanPreparedPosture,
} from "@automovie/interface";

import type { IHumanRetiming } from "../action-admission/IHumanRetiming";
import { retimeHumanTrackRead as retimeRead } from "./retimeHumanTrackRead";

/** The complete and channel-specific reads under a time placement. */
export function retimeHumanTrackReads(
  reads: IAutoMovieMotionHumanPreparedPosture.IReads,
  retiming: IHumanRetiming,
): IAutoMovieMotionHumanPreparedPosture.IReads {
  const { prepareRead }: IAutoMovieMotionHumanPreparedPosture.IReads = reads;
  return {
    read: retimeRead(reads.read, retiming),
    ...(prepareRead === undefined
      ? {}
      : {
          prepareRead: (
            channels: readonly AutoMovieMotionHumanChannel[],
          ): IAutoMovieMotionHumanPreparedPosture["read"] =>
            retimeRead(prepareRead.call(reads, channels), retiming),
        }),
  };
}
