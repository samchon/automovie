import type {
  IAutoMovieMotionFrameTargetLink,
  IAutoMovieMotionFrameTargetSegment,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { HumanFrameAtResult } from "./HumanFrameAtResult";
import type { HumanPostureAt } from "./HumanPostureAt";
import type { IHumanFrameEntityReader } from "./IHumanFrameEntityReader";
import { locateHumanFrameFailure } from "./locateHumanFrameFailure";
import { prepareHumanBoneSelector } from "./prepareHumanBoneSelector";

/** Bind a named feature once. Locate a missing feature at each requested film second. */
export function bindHumanFrameSelector(
  actor: string,
  provider: IHumanFrameEntityReader,
  target:
    | IAutoMovieMotionFrameTargetSite
    | IAutoMovieMotionFrameTargetLink
    | IAutoMovieMotionFrameTargetSegment<IAutoMovieMotionFrameTargetSegment.Face>,
): HumanFrameAtResult {
  if (target.type === "site" && provider.type === "prop") {
    const checked: ReturnType<NonNullable<typeof provider.prepareSite>> =
      provider.prepareSite(target.site);
    return (film: number): ReturnType<HumanFrameAtResult> => {
      const result: ReturnType<typeof checked> = checked(film);
      return result.success ? result : { ...result, value: null };
    };
  }
  const selector: ReturnType<typeof prepareHumanBoneSelector> =
    prepareHumanBoneSelector(
      provider.entity,
      provider.type === "body" ? provider.body : undefined,
      target,
    );
  if (!selector.success)
    return (film: number): ReturnType<HumanFrameAtResult> =>
      locateHumanFrameFailure(selector, actor, film);
  const read: ReturnType<typeof provider.link> = provider.link(
    selector.value.bone,
  );
  return (
    film: number,
    input?: HumanPostureAt,
  ): ReturnType<HumanFrameAtResult> => {
    const bone: IAutoMovieRigidTransform = read(film, input);
    return { success: true, value: selector.value.place(bone) };
  };
}
