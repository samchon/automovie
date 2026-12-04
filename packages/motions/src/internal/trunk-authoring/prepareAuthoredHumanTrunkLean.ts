import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanLimits,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanTrunk,
} from "@automovie/interface";
import { AutoMovieEngineGravity } from "@automovie/engine";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { AutoMovieMotionHumanDefaults } from "../../authoring/AutoMovieMotionHumanDefaults";
import type { IHumanTrunkPoseSpinal } from "../trunk-pose/IHumanTrunkPoseSpinal";
import { AutoMovieMotionHumanLimits } from "../../authoring/AutoMovieMotionHumanLimits";
import { joinHumanParts } from "../part-composition/joinHumanParts";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { prepareHumanTrunkLedInfluence } from "./prepareHumanTrunkLedInfluence";
import { prepareHumanTrunkStatedLean } from "./prepareHumanTrunkStatedLean";
import { prepareHumanTrunkWithinReach } from "../trunk-clearance/prepareHumanTrunkWithinReach";

/**
 * Leans the trunk along a direction by an angle, or by the least lean that
 * keeps goals within reach.
 *
 * Use it for a lean over planted feet: a recoil from a threat (`toward` a
 * target with `away`, `share: "hips"`), a lean toward a listener, a lean that
 * lets the hands reach a table (`within`). For a deep forward bend from the
 * hips use `bow`; for sinking into the knees use `crouch`; for a body tipping
 * off its feet use `AutoMovieMotionHumanPose.root`.
 *
 * With `toward` and `angle`, the lean is shared between the pelvis and the
 * spine as `share` says (`rhythm` when absent: the lumbopelvic rhythm of
 * Esola et al. 1996 forward, a pelvic tilt in any other direction), and the
 * hips travel `shift` metres along it. With `toward` and `shift` and no
 * angle, the hips travel with the trunk upright: a weight shift over planted
 * feet. A direction read from a target is the horizontal direction from the
 * hips to the target's origin, measured on the posture at the window's
 * opening when `frozen` and at every second when `live`. With `within`, the
 * command lists the goals in its part's `leans`, with the window's opening,
 * full weight, last full weight and close as their `start`, `time`,
 * `holdEnd` and `end`; the act's `within` solves them.
 *
 * The stated lean is a primitive on the root and the trunk, and on the head
 * when the spine share gives the cervical joint a weight; another part may
 * not claim those channels over the window. A lean with a spine share reports
 * the defaults `trunk.share.lumbar`, `trunk.share.thoracic` and
 * `trunk.share.cervical`. The part names no events.
 *
 * @param context The occurrence's context.
 * @param props The phases, the window, the direction and angle, the share,
 *   the hips' travel and the goals kept within reach.
 * @returns The part.
 * @throws {AutoMovieMotionHumanRefusal} `parameter`: on `toward` or `angle`
 *   when only one of the two is given (fix: give both, or neither with goals
 *   in `within`), or when neither is given with no goals (fix: give a
 *   direction and an angle, or the goals); on `angle` when it is not positive
 *   (fix: give a positive angle and point `toward` where the lean goes), or
 *   when the share's joints cannot take it from the posture at the window's
 *   opening, with `feasible` the largest angle they take along that direction
 *   (fix: lean less, or use `share: "hips"`); with `share: "ankles"`, when
 *   the planted ankles' dorsiflexion (forward) or plantar flexion (backward)
 *   room from that posture is less than the tilt along the facing, with
 *   `feasible` that room (fix: lean less, or share the lean with the hips).
 * A back or chest goal places the upper back or sternum.
 */
export function prepareAuthoredHumanTrunkLean<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanTrunk.ILean<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  const { influence, variations } = prepareHumanTrunkLedInfluence(
    context,
    props,
    props.phases.influence(props),
  );
  // A lean against a steady force takes the angle whose tangent is the
  // force's share on this body over the body's weight.
  const angle: number | undefined =
    props.angle === undefined || typeof props.angle === "number"
      ? props.angle
      : (Math.atan2(
          props.angle.newtons * props.angle.share,
          context.body.massModel.mass * AutoMovieEngineGravity.STANDARD,
        ) *
          180) /
        Math.PI;
  // A direction with a shift alone travels the hips with the trunk upright.
  const travel: boolean =
    props.toward !== undefined &&
    angle === undefined &&
    props.shift !== undefined;
  if (!travel && (props.toward === undefined) !== (angle === undefined))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: props.toward === undefined ? "toward" : "angle",
      value: props.toward ?? angle,
      reason: "a stated lean needs both a direction and an angle",
      fix: "give toward and angle together, or neither with goals in within",
    });
  const goals: readonly IAutoMovieMotionHumanEffectorGoal[] =
    props.within ?? [];
  if (props.toward === undefined && goals.length === 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "toward",
      value: props.toward,
      reason: "the lean names no direction, no angle and no goal",
      fix: "give toward and angle, or the goals the lean keeps within reach",
    });
  if (angle !== undefined && !(angle > 0))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "angle",
      value: angle,
      feasible: {
        kind: "range",
        minimum: 0,
        maximum: null,
        unit: "degrees",
        open: "minimum",
      },
      reason: `a lean of ${angle} degrees is not positive`,
      fix: "give a positive angle and point toward where the lean goes",
    });
  const share: IAutoMovieMotionHumanTrunk.Share = props.share ?? "rhythm";
  // The spine's shares are read only when the spine takes part of the lean.
  const spine: readonly IAutoMovieMotionHumanDefault.INumbered[] =
    props.toward === undefined ||
    angle === undefined ||
    share === "hips" ||
    share === "ankles"
      ? []
      : [
          AutoMovieMotionHumanDefaults.number(context, {
            key: "trunk.share.lumbar",
          }),
          AutoMovieMotionHumanDefaults.number(context, {
            key: "trunk.share.thoracic",
          }),
          AutoMovieMotionHumanDefaults.number(context, {
            key: "trunk.share.cervical",
          }),
        ];
  const weights: IHumanTrunkPoseSpinal = {
    lumbar: spine[0]?.value ?? 0,
    thoracic: spine[1]?.value ?? 0,
    cervical: spine[2]?.value ?? 0,
  };
  const leans: readonly IAutoMovieMotionHumanTrunk.IWithinLean[] = goals.map(
    (
      goal: IAutoMovieMotionHumanEffectorGoal,
    ): IAutoMovieMotionHumanTrunk.IWithinLean => ({
      goal,
      start: influence.start,
      time: influence.start + influence.rise,
      holdEnd: influence.end - influence.fall,
      end: influence.end,
    }),
  );
  const limits: IAutoMovieMotionHumanLimits["joints"] =
    AutoMovieMotionHumanLimits.of(context).joints;
  return joinHumanParts([
    prepareHumanPart({
      tracks:
        props.toward === undefined || (angle === undefined && !travel)
          ? []
          : prepareHumanTrunkStatedLean(context, {
              toward: props.toward,
              angle: angle ?? 0,
              share,
              shift: props.shift ?? 0,
              weights,
              influence,
              ankle:
                share === "ankles"
                  ? {
                      left: limits.leftFoot?.flexion,
                      right: limits.rightFoot?.flexion,
                    }
                  : { left: undefined, right: undefined },
            }),
      defaults: spine.map(
        (read: IAutoMovieMotionHumanDefault.INumbered) => read.use,
      ),
      variations,
    }),
    prepareHumanTrunkWithinReach(context, { leans }),
  ]);
}
