import {
  AutoMovieCoreRigidTransform,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionFrameTargetKept,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { EntityStage } from "./EntityStage";
import type { HumanFrameAtResult } from "./HumanFrameAtResult";
import { prepareDerivedFrameTarget } from "./prepareDerivedFrameTarget";
import { prepareEnteredFrameTarget } from "./prepareEnteredFrameTarget";

/**
 * Attach a frame to a new neighbour at the offset it had from its old one.
 *
 * ozz-animation keeps an attached object the same way: a constant offset
 * composed on the joint it rides.
 *
 * @see https://github.com/guillaumeblanc/ozz-animation/blob/master/samples/attach/sample_attach.cc
 *   `AttachSampleApplication::OnDisplay`
 */
export function prepareKeptFrameTarget(
  context: IAutoMovieMotionHumanActionContext,
  { axes = "frame" }: Pick<IAutoMovieMotionFrameTargetKept, "axes">,
  of: EntityStage,
  from: EntityStage,
  to: EntityStage,
): EntityStage {
  return prepareDerivedFrameTarget(
    [
      prepareEnteredFrameTarget(context, of),
      prepareEnteredFrameTarget(context, from),
      to,
    ],
    () =>
      ([kept, left, joined]: readonly IAutoMovieRigidTransform[]): ReturnType<HumanFrameAtResult> => ({
        success: true,
        value:
          axes === "frame"
            ? AutoMovieCoreRigidTransform.prepareCompose(joined!)(
                AutoMovieCoreRigidTransform.prepareRelative(left!)(kept!),
              )
            : {
                position: AutoMovieCoreVector3.add(
                  joined!.position,
                  AutoMovieCoreVector3.subtract(kept!.position, left!.position),
                ),
                rotation: kept!.rotation,
              },
      }),
  );
}
