import {
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineMotionSampling,
} from "@automovie/engine";

import { prepareMotionIntervalProgress } from "../phase-clock/prepareMotionIntervalProgress";
import type { Voicing as ResolvePianoScoreVoicingVoicing } from "./resolve-piano-score-voicing/Voicing";
import type { ISample as IPianoScoreHandSample } from "./piano-score-hand/ISample";

/**
 * Find the current voicing or the destination of the hand's transport.
 */
export function preparePianoScoreHand(
  timeline: readonly ResolvePianoScoreVoicingVoicing[],
  returnAt: number,
): (t: number) => IPianoScoreHandSample {
  const final: ResolvePianoScoreVoicingVoicing = timeline.at(-1)!;
  const firstAt: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAtOrAfter(
      timeline.length,
      (index: number): number => timeline[index]!.score.end,
    );
  const transports: readonly ((t: number) => number)[] = timeline.map(
    (note, index) =>
      prepareMotionIntervalProgress(
        timeline[index - 1]?.score.end ?? 0,
        note.score.start,
      ),
  );
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  return (t: number): IPianoScoreHandSample => {
    if (t > final.score.end && returnAt > final.score.end) {
      const ratio: number = (t - final.score.end) / (returnAt - final.score.end);
      return {
        index: timeline.length - 1,
        note: final,
        previous: undefined,
        transport: 1 - share(Math.min(1, ratio)),
      };
    }

    const first: number = Math.min(firstAt(t), timeline.length - 1);
    const note: ResolvePianoScoreVoicingVoicing = timeline[first]!;
    const previous: ResolvePianoScoreVoicingVoicing | undefined =
      timeline[first - 1];
    const transport: number = transports[first]!(t);
    return { index: first, note, previous, transport };
  };
}
