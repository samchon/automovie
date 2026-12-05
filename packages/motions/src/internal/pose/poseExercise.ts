import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanPose, IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionHumanPosture, IAutoMovieMotionHumanBase } from "@automovie/interface";
import { joinHumanParts } from "../part-composition/joinHumanParts";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCustody } from "../../authoring/AutoMovieMotionHumanCustody";
import { prepareHumanExerciseKeys } from "../exercise-keys/prepareHumanExerciseKeys";

import { AutoMovieMotionHumanPose } from "../../authoring/AutoMovieMotionHumanPose";

/**
 * Prepare exercise postures, bearing windows and an existing one-hand grip.
 */
export function poseExercise<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanPose.IExercise<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  const { phases, support, load }: IAutoMovieMotionHumanPose.IExercise<Instant> = props;
  const carry: IAutoMovieMotionHumanPreparedPart | undefined =
    load === undefined
      ? undefined
      : AutoMovieMotionHumanCustody.carry<Instant | "start" | "end">(
          context,
          {
            phases,
            prop: load.prop,
            sides: [load.hand ?? "right"],
            start: "start",
            end: "end",
          },
        );
  // Source: AutoMovie f49a2d2e0, exercise/workout/WorkoutLoad.ts (one hand).
  const fingers: IAutoMovieMotionHumanPosture["joints"] | undefined =
    carry?.holds[0]?.fingers;
  const shapes: readonly IAutoMovieMotionHumanBase.ISupportKey<Instant>[] =
    fingers === undefined
      ? props.keys
      : props.keys.map(
          (key: IAutoMovieMotionHumanBase.ISupportKey<Instant>): IAutoMovieMotionHumanBase.ISupportKey<Instant> => ({
            ...key,
            posture: {
              ...key.posture,
              joints: { ...key.posture.joints, ...fingers },
            },
          }),
        );
  const posed: IAutoMovieMotionHumanPreparedPart =
    support === undefined
      ? AutoMovieMotionHumanPose.keys(context, {
          phases,
          keys: prepareHumanExerciseKeys(context, shapes),
        })
      : AutoMovieMotionHumanBase.support(context, {
          ...support,
          phases,
          keys: shapes,
        });
  return carry === undefined ? posed : joinHumanParts([posed, carry]);
}
