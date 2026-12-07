import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { prepareLayPreparedPosture } from "../../prepared-track-sampling/prepareLayPreparedPosture";
import { prepareReadsPreparedTrack } from "../../prepared-track-sampling/prepareReadsPreparedTrack";
import { prepareWritePreparedJoint } from "../../prepared-track-sampling/prepareWritePreparedJoint";
import type { OverlayTrack } from "./OverlayTrack";
import type { OverlayWrite } from "./OverlayWrite";

/** Prepare the same writers as the evaluator, with no intermediate goals. */
export function prepareOverlayWrite(
  body: IAutoMovieMotionHumanBody,
  tracks: readonly OverlayTrack[],
): OverlayWrite {
  const writes: readonly OverlayWrite[] = tracks.map((track): OverlayWrite => {
    const reads: ReturnType<typeof prepareReadsPreparedTrack> =
      prepareReadsPreparedTrack(track);
    if (track.type === "posture") {
      const lay: ReturnType<typeof prepareLayPreparedPosture> =
        prepareLayPreparedPosture(body, track);
      return (t, posture): IAutoMovieMotionHumanPosture =>
        reads(t, undefined) ? lay(t, posture).posture : posture;
    }
    const write: ReturnType<typeof prepareWritePreparedJoint> =
      prepareWritePreparedJoint(body, track);
    return (t, posture): IAutoMovieMotionHumanPosture => {
      if (reads(t, undefined)) write(t, posture.joints);
      return posture;
    };
  });
  return (t, posture): IAutoMovieMotionHumanPosture => {
    for (const write of writes) posture = write(t, posture);
    return posture;
  };
}
