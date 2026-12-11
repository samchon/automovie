import type {
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedInput,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { AutoMovieMotionHumanEvaluator } from "../../perform/AutoMovieMotionHumanEvaluator";
import { joinHumanParts } from "../part-composition/joinHumanParts";
import { orderHumanTracks } from "../part-composition/orderHumanTracks";
import type { IHumanBeneathInput } from "./IHumanBeneathInput";
import { humanBeneathPosed } from "./humanBeneathPosed";
import { prepareHumanFrame } from "./prepareHumanFrame";

/**
 * The posture a command fits on at a second: the parts beneath
 * (`AutoMovieMotionHumanAuthoring.over`), the carrier's motion first under an
 * overlay, laid over the entry's displayed pose. Its joints are all written and
 * it holds no limb goal.
 *
 * The parts are joined, ordered and their frames prepared once; a second only
 * evaluates them. A known action end admits its terminal sample. A
 * projected reader computes only the declared channels and their dependencies.
 */
export function prepareHumanBeneath(
  context: IAutoMovieMotionHumanActionContext,
  end: number = Infinity,
  channels?: readonly AutoMovieMotionHumanChannel[],
): (t: number) => IAutoMovieMotionHumanPosture {
  const under: IAutoMovieMotionHumanPosture = humanBeneathPosed(
    context.entry.pose,
    context.entry.posture,
  );
  const beneath: readonly IAutoMovieMotionHumanPreparedPart[] =
    context.beneath ?? [];
  if (beneath.length === 0) return (): IAutoMovieMotionHumanPosture => under;
  const joined: IAutoMovieMotionHumanPreparedPart = joinHumanParts(beneath);
  const motion: IAutoMovieMotionHumanPrepared = {
    ...joined,
    tracks: orderHumanTracks(joined.tracks, joined.inputs),
    end,
    interrupts: {},
  };
  const frames: readonly IHumanBeneathInput[] = joined.inputs.map(
    (input: IAutoMovieMotionHumanPreparedInput): IHumanBeneathInput => ({
      sample: prepareHumanFrame(context, input.target)().sample,
      delay: input.delay ?? 0,
    }),
  );
  const read: ReturnType<typeof AutoMovieMotionHumanEvaluator.prepareRead> =
    AutoMovieMotionHumanEvaluator.prepareRead(context.body, motion);
  return (t: number): IAutoMovieMotionHumanPosture =>
    read(
      t,
      frames.map((frame: IHumanBeneathInput): IAutoMovieMotionFrameSample =>
        frame.sample(t - frame.delay),
      ),
      channels,
      under,
    );
}
