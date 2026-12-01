import type {
  IAutoMovieMotionHumanInterruptRow,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";

import { HumanSegmentClock } from "./HumanSegmentClock";
import { composeHumanSegment } from "./composeHumanSegment";
import { prepareHumanInertialization } from "./prepareHumanInertialization";
import { readHumanFrame } from "./readHumanFrame";

/*
 * The transition into an action, as data: the joints' differences at the cut
 * between what its source shows there and what it shows itself, decaying over
 * the cut's blend. A redirection keys its target from the entry state, so it
 * takes none.
 */
export function prepareHumanTransition(
  person: IAutoMovieMotionHumanSegment.IPerson,
  source: IAutoMovieMotionHumanSegment,
  segment: IAutoMovieMotionHumanSegment,
  row: IAutoMovieMotionHumanInterruptRow | undefined,
): IAutoMovieMotionHumanSegment.ITransition {
  const kind: IAutoMovieMotionHumanInterruptRow["kind"] =
    row?.kind ?? "inertialize";
  const blend: number = row?.blend ?? BLEND;
  const cut: number = segment.entryTime;
  const step: number = HumanSegmentClock.STEP;
  const alone: IAutoMovieMotionHumanSegment = {
    ...segment,
    composed: composeHumanSegment({ ...person, segments: [segment] }, segment),
  };
  const before: readHumanFrame.IPerson = { ...person, segments: [source] };
  const after: readHumanFrame.IPerson = { ...person, segments: [alone] };
  return {
    kind,
    blend,
    source,
    cut,
    offsets:
      kind === "redirect"
        ? []
        : prepareHumanInertialization({
            motion: segment.motion,
            start: segment.start,
            cut,
            blend,
            step,
            left: [
              readHumanFrame(before, cut).posture,
              readHumanFrame(before, cut - step).posture,
            ],
            entered: [
              readHumanFrame(after, cut).posture,
              readHumanFrame(after, cut + step).posture,
            ],
          }),
  };
}

/*
 * The decay of a cut that states none, seconds.
 */
const BLEND: number = 0.25;
