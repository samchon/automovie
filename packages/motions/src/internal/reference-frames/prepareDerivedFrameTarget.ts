import type { IAutoMovieRigidTransform } from "@automovie/interface";

import { withContactWarnings } from "../partner-contact/withContactWarnings";
import type { EntityStage } from "./EntityStage";
import type { HumanFrameAtResult } from "./HumanFrameAtResult";
import type { HumanPostureAt } from "./HumanPostureAt";
import type { IEntityBinding } from "./IEntityBinding";
import type { IEntityReader } from "./IEntityReader";
import { prepareFrameTargetTransform } from "./prepareFrameTargetTransform";
import { readWorldFrameTarget } from "./readWorldFrameTarget";

/**
 * Derive one world frame from several others read at the same film second.
 *
 * @param of The frames to read, in order.
 * @param derive Gives the frame from theirs. It binds once for each binding.
 */
export function prepareDerivedFrameTarget(
  of: readonly EntityStage[],
  derive: (
    binding: IEntityBinding,
  ) => (
    frames: readonly IAutoMovieRigidTransform[],
    film: number,
    input?: HumanPostureAt,
  ) => ReturnType<HumanFrameAtResult>,
): EntityStage {
  return (binding: IEntityBinding): IEntityReader => {
    const reads: readonly HumanFrameAtResult[] = of.map(
      (stage: EntityStage): HumanFrameAtResult =>
        prepareFrameTargetTransform(binding.scope, stage(binding)),
    );
    const bound: ReturnType<typeof derive> = derive(binding);
    return readWorldFrameTarget((film, input): ReturnType<HumanFrameAtResult> => {
      const frames: IAutoMovieRigidTransform[] = [];
      const read: ReturnType<HumanFrameAtResult>[] = [];
      for (const at of reads) {
        const frame: ReturnType<HumanFrameAtResult> = at(film, input);
        if (!frame.success) return withContactWarnings(frame, ...read);
        read.push(frame);
        frames.push(frame.value);
      }
      return withContactWarnings(bound(frames, film, input), ...read);
    });
  };
}
