import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanHeld,
  IAutoMovieMotionHumanHeldWork,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IWritingSteadyAim } from "./IWritingSteadyAim";
import { motionHumanHeld } from "../compose/motionHumanHeld";
import { prepareHumanHeldPoint } from "../held-prop/prepareHumanHeldPoint";
import { prepareOffset as humanHandPrepareOffset } from "../hand-placement/human-hand/prepareOffset";

/**
 * The steadying tool's aim: the tool as the other hand holds it, its attitude
 * at the entry, its working point from the wrist and the surface point it
 * presses.
 * @param context The action's context.
 * @param steady The steadying tool and its point.
 * @param side The stroking hand; the other one steadies.
 * @param origin The surface's origin, world metres.
 * @param facing The surface's attitude, world.
 * @returns The aim.
 * When the other hand does not hold the tool or the
 * tool has no such point.
 */
export function prepareWritingSteadyAim(
  context: IAutoMovieMotionHumanActionContext<object>,
  steady: IAutoMovieMotionHumanHeldWork.ISteady,
  side: AutoMovieHumanSide,
  origin: IAutoMovieVector3,
  facing: IAutoMovieQuaternion,
): IWritingSteadyAim {
  const other: AutoMovieHumanSide = side === "left" ? "right" : "left";
  const held: IAutoMovieMotionHumanHeld.IHeld = motionHumanHeld(
    context,
    other,
    steady.tool,
  );
  const frame: IAutoMovieRigidTransform = context
    .prop(steady.tool)
    .frame(context.entry.time);
  return {
    held,
    rotation: AutoMovieEngineQuaternion.normalize(
      AutoMovieEngineQuaternion.multiply(
        frame.rotation,
        AutoMovieEngineQuaternion.inverse(held.frame.rotation),
      ),
    ),
    contact: AutoMovieEngineVector3.add(
      humanHandPrepareOffset(context.body, other, "grip")().point,
      prepareHumanHeldPoint(held)(steady.tip).point,
    ),
    target: AutoMovieEngineVector3.add(
      origin,
      AutoMovieEngineQuaternion.rotateVector(facing, {
        x: steady.at.x,
        y: 0,
        z: steady.at.z,
      }),
    ),
  };
}
