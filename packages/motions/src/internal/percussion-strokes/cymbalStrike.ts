import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCymbalStrike,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { stickStrike } from "./stickStrike";

/**
 * One full stroke of a held drumstick on the near edge of a mounted cymbal
 * (`stickStrike`): raised, thrown down onto the edge and rebounding. The RITMO
 * cymbal recordings document struck cymbals as a playing condition of their
 * own (https://zenodo.org/records/21360429). Stage the edge within reach in
 * front of the performer and align `contact1` with a cue through the chain's
 * `sync`. Events: `ready`, `contact1`, `recover`.
 */
export function cymbalStrike(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCymbalStrike>,
): IAutoMovieMotionHumanPrepared {
  return stickStrike(context, {
    hand: context.params.hand,
    stick: context.params.stick,
    struck: { subject: context.params.cymbal, site: "edge", axis: "cymbal" },
  });
}
