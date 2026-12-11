import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanStep,
  IAutoMovieMotionHumanStepLocomoted,
  IAutoMovieResolvedBones,
  IAutoMovieSkeletonPoseResolution,
} from "@automovie/interface";

import { AutoMovieMotionHumanPosture } from "../../posture/AutoMovieMotionHumanPosture";
import type { IStepLocomotion as IPrepareStepLocomotionStepLocomotion } from "../step-authoring/prepare-step-locomotion/IStepLocomotion";

/**
 * Read displayed ankles only when the independent footfall measure needs them.
 */
export function measureStepped(
  context: IAutoMovieMotionHumanActionContext,
  stepped: IPrepareStepLocomotionStepLocomotion,
): IAutoMovieMotionHumanStepLocomoted {
  const feet: IAutoMovieSkeletonPoseResolution.IBoneDemand = context.body.poseResolution.prepareBones(
    ["leftFoot", "rightFoot"],
  );
  const display: ReturnType<typeof AutoMovieMotionHumanPosture.prepareDisplay> = AutoMovieMotionHumanPosture.prepareDisplay(
    context.body,
  );
  const footfalls: IAutoMovieMotionHumanStep.ILocomoteFootfall[] = [];
  for (const { start, plan } of stepped.stages)
    for (const event of plan.events) {
      const side: AutoMovieHumanSide | undefined = /^leftHeelStrike\d+$/.test(
        event.name,
      )
        ? "left"
        : /^rightHeelStrike\d+$/.test(event.name)
          ? "right"
          : undefined;
      if (side === undefined) continue;
      const bones: IAutoMovieResolvedBones = feet.map(
        display(plan.posture(event.time)),
      );
      footfalls.push({
        side,
        time: start + event.time,
        point: AutoMovieEngineVector3.horizontal(
          bones[AutoMovieEngineBoneIndex[`${side}Foot`]]!.worldPosition,
        ),
      });
    }
  return { duration: stepped.end, footfalls };
}
