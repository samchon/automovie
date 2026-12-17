import { AutoMovieCoreQuaternion } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanStrikingHeld,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanArmAnglesAngles } from "../arm-placement/prepareHumanArmAnglesAngles";
import { HUMAN_ARM_TRAJECTORY_TOLERANCE } from "../body-kinematics/HUMAN_ARM_TRAJECTORY_TOLERANCE";
import type { GraspTrial } from "../body-kinematics/prepare-human-grasp-search/GraspTrial";
import { prepareFit } from "../body-kinematics/prepare-human-grasp-search/prepareFit";
import { HUMAN_CONTACT_TURN_STEP } from "../contact-freedom/HUMAN_CONTACT_TURN_STEP";
import { humanFreedomChoiceTurns } from "../contact-freedom/humanFreedomChoiceTurns";
import type { IGraspDemand } from "../grasp/IGraspDemand";
import { prepareGraspDemandKey } from "../grasp/prepareGraspDemandKey";
import { prepareGraspTrial } from "../grasp/prepareGraspTrial";
import { DOWN as PALM } from "../reference-frames/DOWN";
import { FORWARD } from "../reference-frames/FORWARD";
import type { IHumanToolWork } from "./IHumanToolWork";
import type { IToolWork } from "./IToolWork";
import { KNOTS } from "./prepare-use-tool-target/KNOTS";
import { prepareToolPosed } from "./prepareToolPosed";
import { prepareUseToolCycle } from "./prepareUseToolCycle";
import { toolTangent } from "./toolTangent";

/**
 * Choose a stir's hand turn about the vertical and read its quarter-phase
 * grip frames.
 *
 * The working point and shaft leave the roll about the vertical free. Over
 * the contact planner's turns, minimise the largest wrist deflection from
 * neutral at the four quarter phases. The nearest failed turn stays available
 * to the grip search for its diagnostic when no turn holds the shaft.
 *
 * @param body The performer's body.
 * @param side The hand that stirs.
 * @returns The reader, of the entered posture, the spoon as the grip holds it
 *   with its line from the grip to the face, the stirring circle and the
 *   performer's forward, left and inward directions: the working pose and the
 *   grip frames the stir asks at its quarter phases.
 */
export function prepareStirTurn(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (stir: {
  trial?: GraspTrial | undefined;
  posture: IAutoMovieMotionHumanPosture;
  tool: IAutoMovieMotionHumanStrikingHeld.ITool;
  work: IHumanToolWork;
  forward: IAutoMovieVector3;
  left: IAutoMovieVector3;
  inward: IAutoMovieVector3;
}) => { pose: IToolWork; demands: IGraspDemand[]; error: number; roll: number } {
  const key: ReturnType<typeof prepareGraspDemandKey> = prepareGraspDemandKey(
    body,
    side,
  );
  let fit: ReturnType<typeof prepareFit> | undefined;
  const down: IAutoMovieVector3 = { x: 0, y: -1, z: 0 };
  const around = AutoMovieCoreQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });
  const turns = humanFreedomChoiceTurns(HUMAN_CONTACT_TURN_STEP, side);
  const angles = prepareHumanArmAnglesAngles(side);
  // The stir's face contact is refused past this bound
  // (`prepareTrajectory`), and its line is kept as the spoon's other point.
  const bound: number = HUMAN_ARM_TRAJECTORY_TOLERANCE / 1000;
  return (stir) => {
    const { posture, tool, work, forward, left, inward } = stir;
    const retain = stir.trial &&
      prepareGraspTrial(body, side, posture, stir.trial);
    const posed: ReturnType<typeof prepareToolPosed> = prepareToolPosed({
      line: tool.axis,
      guide: toolTangent(PALM, tool.axis, FORWARD),
      tip: tool.tip,
      on: work.on,
      forward,
    });
    function knots(
      turned: IAutoMovieVector3,
    ): { pose: IToolWork; demands: IGraspDemand[] } {
      const pose: IToolWork = posed(down, turned);
      const cycle: ReturnType<typeof prepareUseToolCycle> = prepareUseToolCycle(
        {
          kind: "stir",
          turn: undefined,
          pose,
          m: body.measure,
          work,
          forward,
          left,
        },
      );
      return {
        pose,
        demands: Array.from(
          { length: KNOTS },
          (_: unknown, index: number): IGraspDemand => {
            const at = cycle(index / KNOTS);
            return {
              posture,
              tool,
              frame: { point: at.grip, rotation: at.rotation },
              back: 0,
              bound,
            };
          },
        ),
      };
    }
    let least = Infinity;
    let best: (ReturnType<typeof knots> & { error: number; roll: number }) | undefined;
    for (const roll of turns) {
      const attempt = knots(
        AutoMovieCoreQuaternion.rotateVector(around(roll), inward),
      );
      let error = 0;
      let wrist = 0;
      for (const demand of attempt.demands) {
        const goal = key(demand);
        const result = stir.trial !== undefined
          ? stir.trial(goal)
          : (fit ??= prepareFit(body, side))(goal, undefined, false, true);
        error =
          Number.isFinite(result.judged) ? Math.max(error, result.judged) : Infinity;
        if (best && error > bound && error >= best.error) break;
        wrist = Math.max(wrist, Math.hypot(...angles(result.pose).hand));
        if (!Number.isFinite(wrist)) {
          // A missing wrist score cannot win even when the tip is on target.
          // If every roll fails, the pickup must see the same failed key.
          demand.least = Infinity;
          error = Infinity;
          break;
        }
        retain?.(demand, goal, result);
        if (best && best.error <= bound && wrist >= least) break;
      }
      if (best === undefined || (error <= bound
        ? best.error > bound || wrist < least
        : error < best.error && best.error > bound)) {
        best = { ...attempt, error, roll };
        least = wrist;
      }
    }
    return best!;
  };
}
