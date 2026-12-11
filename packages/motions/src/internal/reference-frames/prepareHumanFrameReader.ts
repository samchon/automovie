import { AutoMovieEngineMotionFrame } from "@automovie/engine";
import type {
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { HumanFrameBefore } from "./HumanFrameBefore";
import type { HumanFrameDelay } from "./HumanFrameDelay";
import type { HumanFrameAtResult } from "./HumanFrameAtResult";
import type { HumanPostureAt } from "./HumanPostureAt";
import type { IEntityReader } from "./IEntityReader";
import type { EntityStage } from "./EntityStage";
import type { IHumanFrameSolves } from "./IHumanFrameSolves";
import type { IPreparedHumanFrameReader } from "./IPreparedHumanFrameReader";
import { prepareFirstHumanBinding } from "./prepareFirstHumanBinding";
import { prepareFrameTargetTransform } from "./prepareFrameTargetTransform";
import { prepareHumanFrameEntity } from "./prepareHumanFrameEntity";
import { prepareHumanFrameScope } from "./prepareHumanFrameScope";
import { solveHumanFramePlaces } from "./solveHumanFramePlaces";
import { readHumanValidation } from "../human-refusal-diagnostics/readHumanValidation";
import { requireHumanValidation } from "../human-refusal-diagnostics/requireHumanValidation";

/**
 * Bind an authored target for reads at action seconds.
 * The reader adds the action offset before asking its entity readers.
 * A reaction delay applies to another performer's displayed pose.
 */
export function prepareHumanFrameReader(
  context: IAutoMovieMotionHumanActionContext,
  target: IAutoMovieMotionFrameTarget,
  delay?: HumanFrameDelay,
): (before?: HumanFrameBefore) => IPreparedHumanFrameReader {
  const solves: IHumanFrameSolves = solveHumanFramePlaces(context, target);
  const entity: EntityStage = prepareHumanFrameEntity(context, target, solves);
  const scoped: ReturnType<typeof prepareHumanFrameScope> =
    prepareHumanFrameScope(context, delay);
  const offset: number = context.offset;
  return (before?: HumanFrameBefore): IPreparedHumanFrameReader => {
    const supplied = scoped(before);
    const providers = new Map<
      string,
      AutoMovieEngineMotionFrame.IReader<HumanPostureAt>
    >();
    const scope: AutoMovieEngineMotionFrame.IScope<HumanPostureAt> = {
      actor: supplied.actor,
      reader: (
        subject: string,
      ): AutoMovieEngineMotionFrame.IReader<HumanPostureAt> => {
        const known = providers.get(subject);
        if (known !== undefined) return known;
        const bound = supplied.reader(subject);
        providers.set(subject, bound);
        return bound;
      },
    };
    const read: IEntityReader = entity({ before, scope, delay: delay ?? 0 });
    const at: () => HumanFrameAtResult = prepareFirstHumanBinding((): HumanFrameAtResult =>
      prepareFrameTargetTransform(scope, read),
    );
    const sample: () => IPreparedHumanFrameReader["sample"] = prepareFirstHumanBinding((): IPreparedHumanFrameReader["sample"] => {
      const motion: ReturnType<typeof AutoMovieEngineMotionFrame.prepareSample<HumanPostureAt>> =
        AutoMovieEngineMotionFrame.prepareSample(scope, read.shape);
      return motion(read.fixed ?? ((film: number, input?: HumanPostureAt): IAutoMovieMotionFrameTarget.IEntity => requireHumanValidation(read.at(film, input))));
    });
    function atResult(t: number, input?: HumanPostureAt): ReturnType<HumanFrameAtResult> {
      const placed: ReturnType<typeof readHumanValidation<ReturnType<HumanFrameAtResult>>> =
        readHumanValidation(context, (): ReturnType<HumanFrameAtResult> => at()(offset + t, input), t);
      return placed.success ? placed.value : placed;
    }
    return {
      at: (t: number, input?: HumanPostureAt): IAutoMovieRigidTransform =>
        requireHumanValidation(at()(offset + t, input)),
      atResult,
      sample: (t: number, input?: HumanPostureAt): IAutoMovieMotionFrameSample =>
        sample()(offset + t, input),
      sampleResult: (t: number, input?: HumanPostureAt): ReturnType<IPreparedHumanFrameReader["sampleResult"]> =>
        readHumanValidation(context, (): IAutoMovieMotionFrameSample => sample()(offset + t, input), t),
    };
  };
}
