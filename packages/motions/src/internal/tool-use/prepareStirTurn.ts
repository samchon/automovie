import { AutoMovieCoreVector3 } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanStrikingHeld,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_ARM_TRAJECTORY_TOLERANCE } from "../body-kinematics/HUMAN_ARM_TRAJECTORY_TOLERANCE";
import { prepareFit } from "../body-kinematics/prepare-human-grasp-search/prepareFit";
import type { IGraspDemand } from "../grasp/IGraspDemand";
import { prepareGraspDemandKey } from "../grasp/prepareGraspDemandKey";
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
 * A stir asks the spoon's face on its circle and its line upright, and nothing
 * of the spoon's turn about that line, so the hand can lay it from either half
 * turn about the vertical. The inward half stays unless only the outward one
 * fits every quarter knot within the stir's own bound from the entered
 * posture. The pickup reads a candidate grip's frames here, and the stir reads
 * its held grip's, so the grip and the stir judge the same keys.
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
  posture: IAutoMovieMotionHumanPosture;
  tool: IAutoMovieMotionHumanStrikingHeld.ITool;
  work: IHumanToolWork;
  forward: IAutoMovieVector3;
  left: IAutoMovieVector3;
  inward: IAutoMovieVector3;
}) => { pose: IToolWork; demands: IGraspDemand[] } {
  const key: ReturnType<typeof prepareGraspDemandKey> = prepareGraspDemandKey(body, side);
  const fit: ReturnType<typeof prepareFit> = prepareFit(body, side);
  const down: IAutoMovieVector3 = { x: 0, y: -1, z: 0 };
  // The stir's face contact is refused past this bound
  // (`prepareTrajectory`), and its line is kept as the spoon's other point.
  const bound: number = HUMAN_ARM_TRAJECTORY_TOLERANCE / 1000;
  return (stir) => {
    const { posture, tool, work, forward, left, inward } = stir;
    const posed: ReturnType<typeof prepareToolPosed> = prepareToolPosed({
      line: tool.axis,
      guide: toolTangent(PALM, tool.axis, FORWARD),
      tip: tool.tip,
      on: work.on,
      forward,
    });
    function knots(turned: IAutoMovieVector3): { pose: IToolWork; demands: IGraspDemand[] } {
      const pose: IToolWork = posed(down, turned);
      const cycle: ReturnType<typeof prepareUseToolCycle> = prepareUseToolCycle({
        kind: "stir",
        turn: undefined,
        pose,
        m: body.measure,
        work,
        forward,
        left,
      });
      return {
        pose,
        demands: Array.from({ length: KNOTS }, (_: unknown, index: number): IGraspDemand => {
          const at = cycle(index / KNOTS);
          return {
            posture,
            tool,
            frame: { point: at.grip, rotation: at.rotation },
            back: 0,
            bound,
          };
        }),
      };
    }
    // The grasp search passes a key it cannot judge (`prepareHumanGripChoice`).
    function holds(demands: readonly IGraspDemand[]): boolean {
      return demands.every(
        (demand: IGraspDemand): boolean =>
          !(fit(key(demand), undefined, false, true).judged > demand.bound),
      );
    }
    const preferred: ReturnType<typeof knots> = knots(inward);
    if (holds(preferred.demands)) return preferred;
    const opposite: ReturnType<typeof knots> = knots(AutoMovieCoreVector3.scale(inward, -1));
    return holds(opposite.demands) ? opposite : preferred;
  };
}
