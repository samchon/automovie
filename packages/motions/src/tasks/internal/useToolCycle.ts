import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanToolWork,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { HumanToolWork } from "./HumanToolWork";
import type { IToolWork } from "../../compose/tool/IToolWork";
import { TOOL_RAISE } from "../../compose/tool/TOOL_RAISE";
import { TOOL_TURN } from "../../compose/tool/TOOL_TURN";

/*
 * A reader of the hand at a ratio of the work, 0 at a contact and periodic in 1: a hammer's
 * head rising about the wrist and coming down on the work, a saw's teeth
 * running a quarter of the forearm either way of the work point (Starke and
 * Baber 2017, experiment 5), and each other kind's own stroke.
 *
 * Part of `the tool planner`, which prepares it once per plan.
 * Parameter prepared: What the plan prepared for it.
 * Returns: The plan's `cycle`.
 */
export function prepareUseToolCycle(
  prepared: useToolCycle.IPrepared,
): (
  ratio: number,
  amplitude?: number,
) => Pick<IToolWork, useToolCycle.PlanCycle> {
  const { kind, turn, pose, m, work, forward, left }: useToolCycle.IPrepared =
    prepared;
  // `amplitude` scales a free stroke's excursion about its contact, where
  // every excursion is zero, so the contact stays on the work. A stir's
  // circle is bounded by its vessel and keeps its radius.
  switch (kind) {
    case "hammer":
      // The head rises about the wrist and comes down on the work.
      return (ratio: number, amplitude: number = 1): IPlanCycleResult =>
        turn!(
          -TOOL_RAISE * amplitude * (0.5 - 0.5 * Math.cos(CYCLE * ratio)),
        );
    case "saw": {
      // The teeth run a quarter of the forearm either way of the work
      // point, a stroke of half the forearm, about the 14.0 cm median
      // excursion of real sawing (Starke and Baber 2017, experiment 5).
      const reach: number = 0.25 * m.forearm;
      return (ratio: number, amplitude: number = 1): IPlanCycleResult => ({
        grip: AutoMovieEngineVector3.add(
          pose.grip,
          AutoMovieEngineVector3.scale(
            pose.axis,
            reach * amplitude * Math.sin(CYCLE * ratio),
          ),
        ),
        rotation: pose.rotation,
      });
    }
    case "stir": {
      const r: number = work.radius;
      return (ratio: number): IPlanCycleResult => {
        const a: number = CYCLE * ratio;
        return {
          grip: AutoMovieEngineVector3.add(
            pose.grip,
            AutoMovieEngineVector3.add(
              AutoMovieEngineVector3.scale(forward, -r * Math.cos(a) + r),
              AutoMovieEngineVector3.scale(left, r * Math.sin(a)),
            ),
          ),
          rotation: pose.rotation,
        };
      };
    }
    case "screwdriver":
      return (ratio: number, amplitude: number = 1): IPlanCycleResult =>
        turn!(TOOL_TURN * amplitude * Math.sin(CYCLE * ratio));
  }
}

/*
 * One cycle's angle, radians.
 */
const CYCLE: number = 2 * Math.PI;

/*
 * The `cycle` of `the tool planner`, built from what that plan prepared.
 */
export namespace useToolCycle {
  /*
   * The alternatives of `PlanCycle`'s site.
   */
  export type PlanCycle = "grip" | "rotation";

  /*
   * The alternatives of `PlanTurn`'s site.
   */
  export type PlanTurn = "grip" | "rotation";

  /*
   * What `the tool planner` prepared for its `cycle`.
   */
  export interface IPrepared {
    /*
     * The `kind` `the tool planner` prepared.
     */
    kind: IAutoMovieMotionHumanToolWork.Kind;

    /*
     * The `turn` `the tool planner` prepared.
     */
    turn:
      | ((degrees: number) => Pick<IToolWork, PlanTurn>)
      | undefined;

    /*
     * The `pose` `the tool planner` prepared.
     */
    pose: IToolWork;

    /*
     * The body's forearm length, metres.
     */
    m: Pick<IAutoMovieMotionHumanBody["measure"], "forearm">;

    /*
     * The `work` `the tool planner` prepared.
     */
    work: HumanToolWork.IWork;

    /*
     * The `forward` `the tool planner` prepared.
     */
    forward: IAutoMovieVector3;

    /*
     * The `left` `the tool planner` prepared.
     */
    left: IAutoMovieVector3;
  }
}

/*
 * The record of `IPlanCycleResult`'s site.
 */
type IPlanCycleResult = {
  grip: IAutoMovieVector3;
  rotation: IAutoMovieQuaternion;
};
