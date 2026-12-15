import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedTrack,
} from "@automovie/interface";

import { prepareEvaluation } from "../evaluator/prepareEvaluation";
import { orderHumanTracks } from "../part-composition/orderHumanTracks";
import { preparePlantPreparedPosture } from "../prepared-track-sampling/preparePlantPreparedPosture";
import { prepareReadsPreparedTrack } from "../prepared-track-sampling/prepareReadsPreparedTrack";
import { prepareWritePreparedLimb } from "../prepared-track-sampling/prepareWritePreparedLimb";
import { humanBeneathPosed } from "../reference-frames/humanBeneathPosed";

type Read = (time: number) => { success: true; value: IAutoMovieMotionHumanPosture };

/**
 * Bind the fixed steps around a single world-space arm. Only root, joint
 * and independent limb tracks reach this path. They carry no posture slots,
 * closed goals or pending limb targets across the two evaluation slices.
 * A repair changes curves only, so its window retains the terminal rule.
 */
export function preparePickUpTrials(
  context: IAutoMovieMotionHumanActionContext,
  base: IAutoMovieMotionHumanPreparedPart,
  part: IAutoMovieMotionHumanPreparedPart,
  track: IAutoMovieMotionHumanPreparedLimb,
  end: number,
): ((trial: IAutoMovieMotionHumanPreparedLimb) => Read) | undefined {
  const { body, entry } = context;
  const ordered: IAutoMovieMotionHumanPreparedTrack[] =
    orderHumanTracks([...base.tracks, ...part.tracks], []);
  const slot: number = ordered.indexOf(track);
  if (slot < 0 || slot !== ordered.lastIndexOf(track)) return undefined;
  const beneath: IAutoMovieMotionHumanPosture = humanBeneathPosed(entry.pose, entry.posture);
  const terminal: number | undefined = end === Infinity ? undefined : end;
  function slice(tracks: IAutoMovieMotionHumanPreparedTrack[]): ReturnType<typeof prepareEvaluation> {
    return prepareEvaluation(body, { ...part, tracks, end, interrupts: {} }, false, terminal);
  }
  const before: ReturnType<typeof slice> = slice(ordered.slice(0, slot));
  const after: ReturnType<typeof slice> | undefined =
    slot + 1 === ordered.length ? undefined : slice(ordered.slice(slot + 1));
  const active: ReturnType<typeof prepareReadsPreparedTrack> = prepareReadsPreparedTrack(track, terminal);
  const plant: ReturnType<typeof preparePlantPreparedPosture> = preparePlantPreparedPosture(body);
  return (trial: IAutoMovieMotionHumanPreparedLimb): Read => {
    const write: ReturnType<typeof prepareWritePreparedLimb> = prepareWritePreparedLimb(body, trial);
    return (time: number): { success: true; value: IAutoMovieMotionHumanPosture } => {
      // The evaluator allocates a fresh joint table for every time read.
      const initial: IAutoMovieMotionHumanPosture = before(time, [], undefined, beneath).posture;
      if (active(time, undefined)) write(time, [], initial);
      const final: IAutoMovieMotionHumanPosture =
        after === undefined ? initial : after(time, [], undefined, initial).posture;
      return { success: true, value: plant(final, [], true).posture };
    };
  };
}
