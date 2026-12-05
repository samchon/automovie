import type {
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { HumanFrameDelay } from "./HumanFrameDelay";
import type { HumanPostureAt } from "./HumanPostureAt";
import type { IPreparedHumanFrameReader } from "./IPreparedHumanFrameReader";
import { prepareFirstHumanBinding } from "./prepareFirstHumanBinding";
import { prepareHumanFrameReader as prepareFrame } from "./prepareHumanFrameReader";

/**
 * A target read against the posture reader supplied to each evaluation.
 *
 *   The engine passes that reader through to the actor at each sampled
 *   second.
 *
 * @param context The occurrence's context.
 * @param target The frame target.
 * @param delay Seconds another performer is read before the second.
 * @returns The live frame reader.
 */
export function prepareLiveHumanFrame(
  context: IAutoMovieMotionHumanActionContext,
  target: IAutoMovieMotionFrameTarget,
  delay?: HumanFrameDelay,
): IHumanLiveFrameReader {
  const bind = prepareFrame(context, target, delay);
  const read: () => IPreparedHumanFrameReader = prepareFirstHumanBinding(() =>
    bind("live"),
  );
  return {
    at: (before, t): IAutoMovieRigidTransform => read().at(t, before),
    sample: (before, t): IAutoMovieMotionFrameSample =>
      read().sample(t, before),
  };
}

interface IHumanLiveFrameReader {
  at: (before: HumanPostureAt, t: number) => IAutoMovieRigidTransform;
  sample: (before: HumanPostureAt, t: number) => IAutoMovieMotionFrameSample;
}
