import { AutoMovieEngineMotionFrame } from "@automovie/engine";
import type {
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { HumanFrameBefore } from "./HumanFrameBefore";
import type { HumanFrameDelay } from "./HumanFrameDelay";
import type { HumanPostureAt } from "./HumanPostureAt";
import type { IEntityReader } from "./IEntityReader";
import type { IEntityStage } from "./IEntityStage";
import type { IHumanFrameSolves } from "./IHumanFrameSolves";
import type { IPreparedHumanFrameReader } from "./IPreparedHumanFrameReader";
import { prepareFirstHumanBinding } from "./prepareFirstHumanBinding";
import { prepareFrameTargetTransform } from "./prepareFrameTargetTransform";
import { prepareHumanFrameEntity } from "./prepareHumanFrameEntity";
import { prepareHumanFrameScope } from "./prepareHumanFrameScope";
import { solveHumanFramePlaces } from "./solveHumanFramePlaces";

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
  const entity: IEntityStage = prepareHumanFrameEntity(context, target, solves);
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
    const at = prepareFirstHumanBinding(() =>
      prepareFrameTargetTransform(scope, read),
    );
    const sample = prepareFirstHumanBinding(() => {
      const motion = AutoMovieEngineMotionFrame.prepareSample(scope, read.shape);
      return motion(read.fixed ?? read.at);
    });
    return {
      at: (t: number, input?: HumanPostureAt): IAutoMovieRigidTransform =>
        at()(offset + t, input),
      sample: (t: number, input?: HumanPostureAt): IAutoMovieMotionFrameSample =>
        sample()(offset + t, input),
    };
  };
}
