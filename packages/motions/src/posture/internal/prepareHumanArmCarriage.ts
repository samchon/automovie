import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanRefusal,
} from "../../law/AutoMovieMotionHumanRefusal";
import { HUMAN_ARM_SWING_SPAN } from "../../internal/arm-trajectory/swing/HUMAN_ARM_SWING_SPAN";
import type {
  IPreparedHumanArmSwingClearance as IPreparedSwingClearance,
} from "../../internal/arm-trajectory/swing/IPreparedHumanArmSwingClearance";
import { humanArmSwingAbduction as abduction } from "./humanArmSwingAbduction";
import {
  prepareHumanArmSwingClearance as prepareCleared,
} from "../../internal/arm-trajectory/swing/prepareHumanArmSwingClearance";

/*
 * The carriage of a gait's swinging arms: for each named arm, the one
 * abduction a take adds to what the gait writes, the least that keeps the arm
 * clear (as `of` clears one posture) in every posture of the take, read once
 * at `PHASES` phases of one full stride and held through it. People walk with
 * the arms carried a little out from the body, the hands passing the thighs
 * (the shoulder ranges about 20 degrees in abduction and adduction over a
 * stride, Kang et al. 2023, Clinical Shoulder and Elbow; a carriage of a few
 * degrees over a gait's written abduction stays inside it; provisional), and
 * the carriage of one take does not change from step to step; a clearance
 * searched afresh in every frame would follow every hundredth of a degree of
 * a fingertip grazing a thigh along the swing, where abduction barely moves
 * it off.
 * Parameter body: The body.
 * Parameter sides: The arms carried.
 * Parameter projection: Optional genuine ROM projector borrowed only for this
 * operation.
 * Parameter clearance: The occurrence's cap on added abduction, degrees.
 * Returns: The reader of the degrees of abduction per arm, at the instants read,
 * the phases of one of the take's full strides, and the take's complete posture
 * before carriage, optionally borrowing the current FK3/ROM4 operation
 * metadata.
 */
export function prepareHumanArmCarriage(
  body: IAutoMovieMotionHumanBody,
  sides: readonly AutoMovieHumanSide[],
  projection?: IAutoMovieMotionHumanPosture.Projection,
  clearance?: IAutoMovieMotionHumanDefault.INumbered,
): (
  times: readonly number[],
  posture: IAutoMovieMotionHumanActionPlan.Read,
) => Record<AutoMovieHumanSide, number> {
  const project: IAutoMovieMotionHumanPosture.Projection =
    projection ?? body.projection;
  const cap: number = clearance?.value ?? HUMAN_ARM_SWING_SPAN;
  const authored: boolean = clearance?.use.overridden ?? false;
  if (authored)
    AutoMovieMotionHumanRefusal.Bound.least(
      "clearance.armSwing",
      cap,
      0,
      "degrees",
    );
  const { write: cleared }: IPreparedSwingClearance = prepareCleared(
    body,
    sides,
    cap,
  );
  const left: boolean = sides.some(
    (side: AutoMovieHumanSide): boolean => side === "left",
  );
  const right: boolean = sides.some(
    (side: AutoMovieHumanSide): boolean => side === "right",
  );
  return (
    times: readonly number[],
    posture: IAutoMovieMotionHumanActionPlan.Read,
  ): Record<AutoMovieHumanSide, number> =>
    times.reduce<Record<AutoMovieHumanSide, number>>(
      (
        most: Record<AutoMovieHumanSide, number>,
        t: number,
      ): Record<AutoMovieHumanSide, number> => {
        const at: IAutoMovieMotionHumanPosture = posture(t, project);
        const raw: IAutoMovieMotionHumanPosture["joints"] = at.joints;
        const clear: IAutoMovieMotionHumanPosture["joints"] = cleared(
          at,
          undefined,
          most,
          undefined,
          undefined,
          undefined,
          authored ? t : undefined,
        ).joints;
        return {
          left: left
            ? Math.max(
                most.left,
                abduction(clear.leftUpperArm) - abduction(raw.leftUpperArm),
              )
            : most.left,
          right: right
            ? Math.max(
                most.right,
                abduction(clear.rightUpperArm) - abduction(raw.rightUpperArm),
              )
            : most.right,
        };
      },
      { left: 0, right: 0 },
    );
}
