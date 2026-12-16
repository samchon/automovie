import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "./humanFixtureBody";
import { motionActionContext } from "./motionActionContext";

/**
 * Share only immutable anatomy and the prepared quiet stance within a test module.
 * Every action gets fresh placement, seed, entry and observer state. A test that
 * mutates the body or its readers must create its own body instead.
 */
export const motionCompilerEntry = (() => {
  let canonical: Promise<IAutoMovieMotionHumanBody> | undefined;
  return async function entry(offset: number = 0): Promise<IAutoMovieMotionHumanActionContext> {
    canonical ??= humanFixtureBody("m-average");
    return motionActionContext(await canonical, {}, { offset });
  };
})();
