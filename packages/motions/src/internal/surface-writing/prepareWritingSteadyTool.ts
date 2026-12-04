import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanHeld,
  IAutoMovieMotionHumanHeldWork,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionPropHold,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { humanArmPlannedTogether } from "../../compose/internal/humanArmPlannedTogether";
import type { IWritingSteadyAim } from "./IWritingSteadyAim";
import type { IWritingSteadyTool } from "./IWritingSteadyTool";
import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import { humanArmCarryCarried } from "../../compose/internal/humanArmCarryCarried";
import { humanHeldGrip } from "../../compose/internal/humanHeldGrip";
import { humanHeldHold } from "../../compose/internal/humanHeldHold";
import { prepareHumanArmAnglesAngles } from "../../compose/internal/prepareHumanArmAnglesAngles";
import { requireHeldStrokeReach } from "../held-stroke/requireHeldStrokeReach";
import { prepareWritingSteadyAim } from "./prepareWritingSteadyAim";

/*
 * The other hand's held tool kept on one point of the work through the
 * stroke: its arm primitive, its grip contact, its kept hold and fingers.
 * Parameter context: The action's context.
 * Parameter steady: The steadying tool and its point.
 * Parameter side: The stroking hand; the other one steadies.
 * Parameter origin: The surface's origin, world metres.
 * Parameter facing: The surface's attitude, world.
 * Parameter clock: The stroke's clock.
 * Parameter turn: The steadying tool's turn about the surface's normal (`splay`);
 * none when absent.
 * Parameter together: The group the stroking arm is planned in, so the two arms
 * are one problem over one span; planned alone when absent.
 * Returns: The steadying hand's parts.
 * When the other hand does not hold the tool, the tool
 * has no such point, or the point is beyond the arm.
 */
export function prepareWritingSteadyTool(
  context: IAutoMovieMotionHumanActionContext<object>,
  steady: IAutoMovieMotionHumanHeldWork.ISteady,
  side: AutoMovieHumanSide,
  origin: IAutoMovieVector3,
  facing: IAutoMovieQuaternion,
  clock: IAutoMovieMotionClock,
  turn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.identity(),
  together?: ReturnType<typeof humanArmPlannedTogether>,
): IWritingSteadyTool {
  const other: AutoMovieHumanSide = side === "left" ? "right" : "left";
  const aim: IWritingSteadyAim = prepareWritingSteadyAim(
    context,
    steady,
    side,
    origin,
    facing,
  );
  const held: IAutoMovieMotionHumanHeld.IHeld = aim.held;
  const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.normalize(
    AutoMovieEngineQuaternion.multiply(turn, aim.rotation),
  );
  const contact: IAutoMovieVector3 = aim.contact;
  const lever: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    rotation,
    contact,
  );
  // The steadying tip presses over the radius it declares; none, a point.
  const radius: number =
    held.affordances.find(
      (affordance: IAutoMovieAffordance): boolean =>
        affordance.id === steady.tip,
    )?.radius ?? 0;
  const target: IAutoMovieVector3 = aim.target;
  requireHeldStrokeReach(context, other, [target], lever);
  const bend: IAutoMovieVector3 = AutoMovieMotionHumanBend.prepareHang(
    context.body,
    other,
  )(context.entry.posture);
  const kept: IAutoMovieMotionPropHold = humanHeldHold(context, held);
  return {
    primitive: humanArmCarryCarried({
      body: context.body,
      side: other,
      start: 0,
      end: clock.end,
      ...(together === undefined ? {} : { together }),
      span: {
        start: 0,
        ready: clock.time("strokeStart"),
        relax: clock.time("strokeEnd"),
        end: clock.end,
      },
      rest: prepareHumanArmAnglesAngles(other)(context.entry.pose),
      disc: radius,
      weight: clock.envelope(["start", "ready"], ["relax", "end"]),
      goal: (
        _posture: IAutoMovieMotionHumanPosture,
        _t: number,
      ): IAutoMovieHumanLimbGoal => ({
        point: AutoMovieEngineVector3.subtract(target, lever),
        rotation,
        contact,
        bend,
      }),
    }),
    contact: humanHeldGrip(held),
    hold: kept,
  };
}
