import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieHumanLimbReference,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";
import { StrikingTarget } from "../../striking/internal/StrikingTarget";
import type { StaggerFeet } from "./StaggerFeet";
import { staggerKnots } from "./staggerKnots";
import { staggerRecover } from "./staggerRecover";
import { walkReachWeight } from "../../compose/locomotion/walkReach";
import { humanTrunkPosePivot } from "../../compose/internal/humanTrunkPosePivot";
import { humanFootHeading } from "../../posture/internal/humanFootHeading";

/*
 * Prepare to write the recovery's feet, knee poles and trunk on the pose that
 * follows the pendulum. During the reaction the feet turn off the exact entry
 * rocker without lifting its bearing point. An incoming ankle uses the same
 * contact offset at the end of swing as at the first stance instant, and the
 * touchdown's knee solution guides both sides of that join.
 * Parameter body: The body whose knee and rocker geometry the recovery reads.
 * Parameter entered: The displayed entry and its actual feet.
 * Parameter recovery: The admitted landing events and feet.
 * Parameter landing: One scoped reference per actual touchdown, by the step's
 * place among the recovery's steps, none while they are not yet read.
 * Returns: The current posture writer.
 */
export function prepareStaggerRocking(
  body: IAutoMovieMotionHumanActionContext["body"],
  entered: IAutoMovieMotionHumanActionContext["entry"],
  recovery: staggerRecover.IRecovery,
  landing: readonly (IAutoMovieHumanLimbReference | undefined)[],
): (frame: IFrame) => IAutoMovieMotionHumanPosture {
  const entry: IAutoMovieMotionHumanPosture = entered.posture;
  const entryFeet: ReturnType<typeof StrikingTarget.feet> =
    StrikingTarget.feet(entered);
  const schedule: Record<AutoMovieHumanSide, staggerRecover.IFoot> = {
    left: staggerRecover.prepareFoot(recovery.steps, "left"),
    right: staggerRecover.prepareFoot(recovery.steps, "right"),
  };
  const poles: Record<
    AutoMovieHumanSide,
    ReturnType<typeof staggerKnots.prepareKneePole>
  > = {
    left: staggerKnots.prepareKneePole(body, "left"),
    right: staggerKnots.prepareKneePole(body, "right"),
  };
  const toes: Record<AutoMovieHumanSide, number> = {
    left: entry.joints.leftToes?.[0] ?? 0,
    right: entry.joints.rightToes?.[0] ?? 0,
  };
  const entryLegs: Record<
    AutoMovieHumanSide,
    IAutoMovieMotionHumanPosture["limbs"]["leftLeg"]
  > = { left: entry.limbs.leftLeg, right: entry.limbs.rightLeg };
  return ({
    posture,
    solved,
    root,
    t,
    reacting,
  }: IFrame): IAutoMovieMotionHumanPosture => {
    const {
      feet: scheduled,
      settled,
      reached,
      trunk,
      ease,
    }: ReturnType<StaggerFeet["solve"]> = solved;
    function toe(side: AutoMovieHumanSide): number {
      return toes[side] + (reached[side].toes - toes[side]) * reacting;
    }
    function leg(side: AutoMovieHumanSide): IAutoMovieHumanLimbGoal {
      // The knee points over the foot's own heading.
      const knee: IAutoMovieVector3 = poles[side](
        root,
        settled.yaw,
        humanFootHeading(reached[side].rotation),
      );

      // Keep the exact foot rocker and its matching toe articulation.
      // Only the knee pole can blend from the entry without moving the
      // lowest socket. The fitting branch then follows each landing key.
      const place: number | undefined = schedule[side].started(t);
      const step: staggerRecover.IStep | undefined =
        place === undefined ? undefined : recovery.steps[place];
      const bearing: boolean = scheduled[side].swing === undefined;
      const socket: IAutoMovieVector3 = settled.contacts[side];
      const proximity: number = walkReachWeight(scheduled[side]);
      const goal: IAutoMovieHumanLimbGoal = {
        point: reached[side].ankle,
        bend:
          step === undefined && ease < 1 && entryLegs[side]?.bend !== undefined
            ? AutoMovieEngineVector3.lerp(entryLegs[side]!.bend!, knee, ease)
            : knee,
        rotation: reached[side].rotation,
        ...(bearing ? { planted: true } : {}),
        // Give the landing rocker the same socket on each side of
        // touch-down. Its contact first follows the incoming ankle, then
        // bears in the fixed stance frame at the event.
        ...(proximity === 0
          ? {}
          : { contact: AutoMovieEngineVector3.scale(socket, proximity) }),
      };
      if (reacting < 1 && bearing) {
        const foot: IAutoMovieMotionHumanFoot.IPlacement = entryFeet[side];
        const at: IAutoMovieVector3 = AutoMovieEngineVector3.lerp(
          AutoMovieEngineVector3.add(
            foot.ankle,
            AutoMovieEngineQuaternion.rotateVector(foot.rotation, socket),
          ),
          AutoMovieEngineVector3.add(
            goal.point,
            AutoMovieEngineQuaternion.rotateVector(
              reached[side].rotation,
              socket,
            ),
          ),
          reacting,
        );
        goal.rotation = AutoMovieEngineQuaternion.slerp(
          foot.rotation,
          reached[side].rotation,
          reacting,
        );
        goal.point = AutoMovieEngineVector3.subtract(
          at,
          AutoMovieEngineQuaternion.rotateVector(goal.rotation, socket),
        );
      }
      const reference: IAutoMovieHumanLimbReference | undefined =
        place === undefined ? undefined : landing[place];
      if (reference !== undefined && step !== undefined)
        goal.reference = {
          ...reference,
          weight: AutoMovieEngineMotionSampling.minimumJerkShare(
            (t - step.start) / (step.land - step.start),
          ),
        };
      return goal;
    }
    const limbs: IAutoMovieMotionHumanPosture["limbs"] = {
      ...posture.limbs,
      leftLeg: leg("left"),
      rightLeg: leg("right"),
    };
    // The trunk tilts about the hips against the fall (`staggerLean`),
    // so the legs stay on their feet.
    return humanTrunkPosePivot(
      body,
      {
        ...posture,
        root,
        yaw: settled.yaw,
        joints: {
          ...posture.joints,
          leftToes: [toe("left"), 0, 0],
          rightToes: [toe("right"), 0, 0],
        },
        limbs,
      },
      trunk,
    );
  };
}

/*
 * The settled recovery and the exact root and phase its legs use for this
 * query.
 */
interface IFrame {
  posture: IAutoMovieMotionHumanPosture;
  solved: ReturnType<StaggerFeet["solve"]>;
  root: IAutoMovieVector3;
  t: number;
  reacting: number;
}
