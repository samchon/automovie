import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBend,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanReach,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import { AutoMovieMotionHumanDominance } from "../../authoring/AutoMovieMotionHumanDominance";
import { AutoMovieMotionHumanReach } from "../../authoring/AutoMovieMotionHumanReach";
import { prepareHumanBendTrunk } from "../bend-search/prepareHumanBendTrunk";
import { readHumanValidation } from "../human-refusal-diagnostics/readHumanValidation";
import { prepareHumanReachTrajectoryArmResult } from "../reach-placement/prepareHumanReachTrajectoryArmResult";
import { prepareHumanFrame } from "../reference-frames/prepareHumanFrame";
import { prepareHumanFrameLocal } from "../reference-frames/prepareHumanFrameLocal";
import { sided } from "./sided";

/**
 * The hand less strained by a goal: each hand's elbow placed where it strains
 * least for the goal's wrist (`AutoMovieMotionHumanBend.solve`), and the hand
 * of the lesser strain chosen. Where neither hand reaches, the one with the
 * larger slack (`prepareMeasure`); on an exact tie, the hand on the target's side of
 * the body's heading, and the performer's dominant hand for a target on its
 * midline.
 */
export function reachSide(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanReach.ISide,
): IAutoMovieResult<AutoMovieHumanSide, IAutoMovieMotionError, AutoMovieHumanSide | null> {
  const time: number = props.time ?? 0;
  const posture: IAutoMovieMotionHumanPosture = context.entry.posture;
  const trunk: IAutoMovieMotionHumanBend.ITrunk = prepareHumanBendTrunk(
    context.body,
  )(posture);
  function goalOf(side: AutoMovieHumanSide): IAutoMovieMotionHumanEffectorGoal {
    const goal: IAutoMovieMotionHumanEffectorGoal = sided(props.goal, side);
    return side === "left" && props.leftTarget !== undefined
      ? { ...goal, target: props.leftTarget }
      : goal;
  }
  function strain(side: AutoMovieHumanSide): IAutoMovieResult<number, IAutoMovieMotionError, null> {
    const prepared: ReturnType<typeof prepareHumanReachTrajectoryArmResult> = prepareHumanReachTrajectoryArmResult(
      context,
      {
        side,
        goal: goalOf(side),
        shape: "relaxed",
        opening: time,
        contact: time,
        back: 0,
        uses: [],
        variations: [],
      },
    );
    if (!prepared.success) return prepared;
    const placed: IAutoMovieResult<IAutoMovieHumanLimbGoal, IAutoMovieMotionError, null> = readHumanValidation(
      context, (): IAutoMovieHumanLimbGoal => prepared.value(posture, time), time,
    );
    if (!placed.success) return placed;
    const goal: IAutoMovieHumanLimbGoal = placed.value;
    const moment: Pick<
      IAutoMovieMotionHumanBend.ISolve,
      "posture" | "trunk" | "point" | "rotation"
    > = {
      posture,
      trunk,
      point: goal.point,
      ...(goal.rotation === undefined ? {} : { rotation: goal.rotation }),
    };
    const fixed: Parameters<typeof AutoMovieMotionHumanBend.prepareSolve>[0] = { body: context.body, side };
    const measured: IAutoMovieResult<number, IAutoMovieMotionError, null> = readHumanValidation(
      context, (): number => AutoMovieMotionHumanBend.prepareStrain(fixed)(
        moment, AutoMovieMotionHumanBend.prepareSolve(fixed)(moment),
      ),
      time,
    );
    return !measured.success && measured.errors.every(({ kind }: IAutoMovieMotionError): boolean => kind === "reach")
      ? { success: true, value: Infinity }
      : measured;
  }
  const left: ReturnType<typeof strain> = strain("left");
  const right: ReturnType<typeof strain> = strain("right");
  if (!left.success && !right.success)
    return { success: false, value: null, errors: [...left.errors, ...right.errors] };
  if (!left.success) return { ...left, value: "right" };
  if (!right.success) return { ...right, value: "left" };
  if (left.value < right.value) return { success: true, value: "left" };
  if (right.value < left.value) return { success: true, value: "right" };
  if (left.value === Infinity) {
    const target: IAutoMovieMotionFrameTarget = props.goal.target;
    const leftSlack: IAutoMovieResult<number, IAutoMovieMotionError, null> = readHumanValidation(context, (): number => AutoMovieMotionHumanReach.prepareMeasure(context, {
      limb: "leftArm",
      side: "left",
      target: props.leftTarget ?? target,
    })(time).slack, time);
    if (!leftSlack.success) return leftSlack;
    const rightSlack: IAutoMovieResult<number, IAutoMovieMotionError, null> = readHumanValidation(context, (): number => AutoMovieMotionHumanReach.prepareMeasure(context, {
      limb: "rightArm",
      side: "right",
      target,
    })(time).slack, time);
    if (!rightSlack.success) return rightSlack;
    if (leftSlack.value !== rightSlack.value)
      return { success: true, value: leftSlack.value > rightSlack.value ? "left" : "right" };
  }
  // The body's left is its heading's +X in the floor frame. A target on the
  // midline, the tie a symmetric body gives, goes to the dominant hand, which
  // people reach midline targets with (Bryden, Pryde and Roy 2000).
  const target: IAutoMovieResult<IAutoMovieVector3, IAutoMovieMotionError, null> = readHumanValidation(
    context, (): IAutoMovieVector3 => prepareHumanFrame(context, props.goal.target)().at(time).position, time,
  );
  if (!target.success) return target;
  const x: number = prepareHumanFrameLocal({
    origin: posture.root,
    yaw: posture.yaw,
  })(target.value).x;
  const value: AutoMovieHumanSide = x > 0
    ? "left"
    : x < 0
      ? "right"
      : AutoMovieMotionHumanDominance.hand(context);
  return { success: true, value };
}
