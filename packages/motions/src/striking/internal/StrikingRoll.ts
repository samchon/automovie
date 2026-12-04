import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanResolveHumanPosture,
  IAutoMovieMotionHumanStrikingHeld,
  IAutoMovieMotionHumanStrikingRoll,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import { prepareResolveHumanTrunk } from "../../compose/internal/prepareResolveHumanTrunk";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HUMAN_FREEDOM_CHOICE_EXACT } from "../../posture/internal/HUMAN_FREEDOM_CHOICE_EXACT";
import { HumanHand } from "../../posture/internal/HumanHand";
import { humanFreedomChoiceChosen } from "../../posture/internal/humanFreedomChoiceChosen";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareResolveHumanPosture } from "../../posture/internal/prepareResolveHumanPosture";
import { StrikingHeld } from "./StrikingHeld";
import { StrikingHeldGoal } from "./StrikingHeldGoal";
import { prepareStrikingHandStrain } from "../../internal/striking-blade/prepareStrikingHandStrain";

/*
 * Whether the arm can hold a held tool in a pose, and the turn of the tool
 * about its own line where the action leaves it free.
 *
 * The hand holds the tool as it took it, so a pose of the tool asks the hand
 * for one rotation, and the arm gives it only inside the ranges of the
 * shoulder, the forearm's twist and the wrist. What the arm gives is found the
 * only way that counts the ranges: the arm is fitted to the pose on the body as
 * it stands at the decisive instant, and the tool is read back from the fitted
 * hand. A pose the fitted hand misses is never played: it is refused when the
 * plan is built.
 *
 * A thrust states where the point goes and about which way the blade runs, a
 * levelled muzzle where the bore points, and neither states which way the edge
 * or the sights face; `StrikingRollHand` chooses that turn, and a lean of the
 * line inside a cone, by the same fit.
 */
export namespace StrikingRoll {
  /*
   * How far the fitted hand may leave a tool's point of its decisive pose
   * before the pose is refused, metres: under the campaign's 15 mm contact
   * bound, so a planned pose that passes also passes on screen.
   */
  export const MISS: number = 0.01;

  /*
   * How many of the candidate frames, the nearest by the arm's two-segment
   * reach, are fitted before one is chosen.
   */
  export const TRIED: number = 16;

  /*
   * How far the arm, fitted to a tool's pose, leaves the tool from where the
   * pose asks it.
   * Parameter context: The action's context.
   * Parameter tool: The tool.
   * Parameter back: The point of the tool the pose keeps, metres behind its working
   * point.
   * Returns: A reader of the greater of the kept point's and the working
   * point's displacement, metres, at the hand frame asked and the body as it
   * stands at the decisive instant; a pose that keeps the working point itself
   * reads the line at the tool's own length in place of the kept point.
   */
  export function prepareMiss(
    context: Pick<IAutoMovieMotionHumanActionContext, "body">,
    tool: IAutoMovieMotionHumanStrikingHeld.ITool,
    back: number,
  ): (
    frame: IAutoMovieMotionHumanStrikingHeld.IHandFrame,
    posture: IAutoMovieMotionHumanPosture,
  ) => number {
    const left: boolean = tool.side === "left";
    const goalOf: ReturnType<typeof StrikingHeldGoal.prepare> =
      StrikingHeldGoal.prepare(context, tool, back);
    const hang: ReturnType<typeof AutoMovieMotionHumanBend.prepareHang> =
      AutoMovieMotionHumanBend.prepareHang(context.body, tool.side);
    const resolveAt: ReturnType<typeof prepareResolveHumanPosture> =
      prepareResolveHumanPosture(context.body);
    const handAt: ReturnType<typeof preparePoseBones> = preparePoseBones(
      context.body,
      [left ? "leftHand" : "rightHand"],
    );
    const gripAt: ReturnType<typeof HumanHand.prepareFrame> =
      HumanHand.prepareFrame(context.body, tool.side, "grip");
    const hand: number = left
      ? AutoMovieEngineBoneIndex.leftHand
      : AutoMovieEngineBoneIndex.rightHand;
    const strayed: ReturnType<typeof StrikingHeld.prepareStrayed> =
      StrikingHeld.prepareStrayed(tool, back);
    const bend: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    return (
      frame: IAutoMovieMotionHumanStrikingHeld.IHandFrame,
      posture: IAutoMovieMotionHumanPosture,
    ): number => {
      const arm: IAutoMovieHumanLimbGoal = {
        ...goalOf(frame, bend),
        // The hanging arm remains the named fallback for an unconstrained elbow.
        bend: hang(posture),
      };
      const fittedPose: IAutoMovieMotionHumanResolveHumanPosture.ISeeded =
        resolveAt({
          ...posture,
          limbs: {
            ...posture.limbs,
            ...(left ? { leftArm: arm } : { rightArm: arm }),
          },
        });
      const bones: IAutoMovieResolvedBones = handAt(fittedPose.pose);
      const fitted: IAutoMovieMotionHumanStrikingHeld.IHandFrame = {
        point: gripAt(bones).point,
        rotation: bones[hand]!.worldRotation,
      };
      return strayed(fitted, frame);
    };
  }

  /*
   * How far a tool pose is from one the arm holds with a straight wrist,
   * metres: a straight wrist puts the elbow one forearm back from the wrist
   * along the hand, and the arm holds the pose when that elbow lies one upper
   * arm from the shoulder, so the residual of that distance ranks poses before
   * any is fitted.
   * Parameter context: The action's context.
   * Parameter tool: The tool.
   * Returns: A reader of metres, not negative, at the hand frame asked and the
   * body as it stands at the decisive instant.
   */
  export function prepareStrain(
    context: Pick<IAutoMovieMotionHumanActionContext, "body">,
    tool: IAutoMovieMotionHumanStrikingHeld.ITool,
  ): (
    frame: IAutoMovieMotionHumanStrikingHeld.IHandFrame,
    posture: IAutoMovieMotionHumanPosture,
  ) => number {
    const shoulder: ReturnType<typeof prepareShoulder> = prepareShoulder(
      context,
      tool.side,
    );
    const strain: ReturnType<typeof prepareStrikingHandStrain> = prepareStrikingHandStrain(
      context.body,
      tool.side,
    );
    return (
      frame: IAutoMovieMotionHumanStrikingHeld.IHandFrame,
      posture: IAutoMovieMotionHumanPosture,
    ): number => strain(frame, shoulder(posture));
  }

  /*
   * The tool pose the arm holds, chosen from the freedoms a law leaves it.
   *
   * A law states a pose by values (a roll about the tool's line, a lean of the
   * line inside a cone, an offset of the placed point inside a region) and the
   * frame those values give; the shared chooser (`humanFreedomChoiceChosen`)
   * tries them in the law's order and refines the least missed, each judged at
   * the decisive instant by `prepareMiss`. `prepareReachable` then judges the
   * result, so a pose no freedom lets the arm hold is still refused.
   * Parameter context: The action's context.
   * Parameter tool: The tool.
   * Parameter back: The point of the tool the pose keeps, metres behind its
   * working point.
   * Returns: A reader of the chosen hand frame from the pose's frame by its
   * values, the tried values in order of preference, each freedom and the body
   * at the decisive instant.
   * When no values are tried.
   */
  export function prepareChosen(
    context: Pick<IAutoMovieMotionHumanActionContext, "body">,
    tool: IAutoMovieMotionHumanStrikingHeld.ITool,
    back: number,
  ): (
    props: Omit<IAutoMovieMotionHumanStrikingRoll.IChoice, "back">,
  ) => IAutoMovieMotionHumanStrikingHeld.IHandFrame {
    const miss: ReturnType<typeof prepareMiss> = prepareMiss(
      context,
      tool,
      back,
    );
    return (
      props: Omit<IAutoMovieMotionHumanStrikingRoll.IChoice, "back">,
    ): IAutoMovieMotionHumanStrikingHeld.IHandFrame => {
      const { frame, tried, freedoms, posture } = props;
      return frame(
        humanFreedomChoiceChosen({
          tried,
          freedoms,
          judge: (values: readonly number[]): number[] => {
            const posed: IAutoMovieMotionHumanStrikingHeld.IHandFrame =
              frame(values);
            try {
              const current: IAutoMovieMotionHumanPosture =
                typeof posture === "function" ? posture(posed) : posture;
              return [miss(posed, current)];
            } catch (error) {
              if (error instanceof AutoMovieMotionHumanRefusal)
                return [Infinity];
              throw error;
            }
          },
        }).values,
      );
    };
  }
  /*
   * Of a law's candidate tool poses, in its order of preference, the first the
   * arm holds exactly, else the one the fitted hand misses least: what a law
   * that leaves a pose's freedom to the arm chooses by.
   * Parameter context: The action's context.
   * Parameter tool: The tool.
   * Parameter candidates: The poses, each built only when it is tried, preferred
   * first.
   * Parameter back: The point of the tool the pose keeps, metres behind its working
   * point.
   * Parameter posture: The body as it stands at the decisive instant.
   * Returns: The chosen hand frame.
   * When there is no candidate.
   */
  export function best(
    context: Pick<IAutoMovieMotionHumanActionContext, "body">,
    tool: IAutoMovieMotionHumanStrikingHeld.ITool,
    candidates: readonly (() => IAutoMovieMotionHumanStrikingHeld.IHandFrame)[],
    back: number,
    posture: IAutoMovieMotionHumanPosture,
  ): IAutoMovieMotionHumanStrikingHeld.IHandFrame {
    const miss: ReturnType<typeof prepareMiss> = prepareMiss(
      context,
      tool,
      back,
    );
    let chosen: IAutoMovieMotionHumanStrikingHeld.IHandFrame | undefined;
    let least: number = Infinity;
    for (const candidate of candidates) {
      if (least <= HUMAN_FREEDOM_CHOICE_EXACT) break;
      const frame: IAutoMovieMotionHumanStrikingHeld.IHandFrame = candidate();
      const missed: number = miss(frame, posture);
      if (missed < least - HUMAN_FREEDOM_CHOICE_EXACT) {
        least = missed;
        chosen = frame;
      }
    }
    if (chosen === undefined) throw new Error("A tool pose has no candidate");
    return chosen;
  }

  /*
   * Refuse a tool pose the arm cannot hold: its wrist beyond the straight arm,
   * or a pose the fitted hand leaves the tool off.
   * Parameter context: The action's context.
   * Parameter tool: The tool.
   * Parameter back: The point of the tool the pose keeps, metres behind its working
   * point.
   * Parameter fix: What the author can change about the reach.
   * Returns: A reader that refuses at the hand frame asked and the body as it
   * stands at the decisive instant.
   * On `target` when the wrist is farther from the
   * shoulder than the upper arm and the forearm together; on `grasp` when the
   * arm fitted to the pose leaves the tool more than `MISS` from where the
   * pose asks it.
   */
  export function prepareReachable(
    context: Pick<IAutoMovieMotionHumanActionContext, "body">,
    tool: IAutoMovieMotionHumanStrikingHeld.ITool,
    back: number,
    fix: string,
  ): (
    frame: IAutoMovieMotionHumanStrikingHeld.IHandFrame,
    posture: IAutoMovieMotionHumanPosture,
  ) => void {
    const grip: IAutoMovieVector3 = HumanHand.prepareOffset(
      context.body,
      tool.side,
      "grip",
    )().point;
    const limit: number =
      context.body.measure.upperArm + context.body.measure.forearm;
    const shoulder: ReturnType<typeof prepareShoulder> = prepareShoulder(
      context,
      tool.side,
    );
    const miss: ReturnType<typeof prepareMiss> = prepareMiss(
      context,
      tool,
      back,
    );
    return (
      frame: IAutoMovieMotionHumanStrikingHeld.IHandFrame,
      posture: IAutoMovieMotionHumanPosture,
    ): void => {
      const wrist: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        frame.point,
        AutoMovieEngineQuaternion.rotateVector(frame.rotation, grip),
      );
      const distance: number = AutoMovieEngineVector3.distance(
        wrist,
        shoulder(posture),
      );
      if (distance > limit)
        throw new AutoMovieMotionHumanRefusal({
          kind: "reach",
          axis: "target",
          value: distance,
          feasible: { kind: "range", minimum: 0, maximum: limit, unit: "m" },
          reason: `the ${tool.side} wrist would be ${distance.toFixed(3)} m from its shoulder, beyond the arm's ${limit.toFixed(3)} m`,
          fix,
        });
      const missed: number = miss(frame, posture);
      if (missed > MISS)
        throw new AutoMovieMotionHumanRefusal({
          kind: "reach",
          axis: "grasp",
          value: missed,
          feasible: { kind: "range", minimum: 0, maximum: MISS, unit: "m" },
          reason: `as the ${tool.side} hand holds ${tool.prop ?? "nothing"}, the arm cannot turn it to this pose: fitted, it leaves the tool ${(missed * 1000).toFixed(0)} mm from where the pose asks it, with the wrist at ${((100 * distance) / limit).toFixed(0)} percent of the arm's length from the shoulder`,
          fix: "take the tool by a grasp made for this use (pickUp's `use`), stand so the stroke runs nearer the arm's own line, or choose another stroke",
        });
    };
  }

  /*
   * The holding arm's shoulder joint on a posture, world metres.
   * Parameter context: The action's context.
   * Parameter side: The arm.
   * Returns: A reader of the joint at a posture.
   */
  export function prepareShoulder(
    context: Pick<IAutoMovieMotionHumanActionContext, "body">,
    side: AutoMovieHumanSide,
  ): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieVector3 {
    const trunk: ReturnType<typeof prepareResolveHumanTrunk> =
      prepareResolveHumanTrunk(context.body, [
        side === "left" ? "leftUpperArm" : "rightUpperArm",
      ]);
    const upperArm: number =
      side === "left"
        ? AutoMovieEngineBoneIndex.leftUpperArm
        : AutoMovieEngineBoneIndex.rightUpperArm;
    return (posture: IAutoMovieMotionHumanPosture): IAutoMovieVector3 =>
      trunk(posture)[upperArm]!.worldPosition;
  }
}
