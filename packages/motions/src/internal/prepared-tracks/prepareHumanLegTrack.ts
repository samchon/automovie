import { type AutoMovieEngineMotionKeyCurve } from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieMotionHumanPreparedLimb,
} from "@automovie/interface";

import { prepareFrameHumanBone } from "../action-preparation/prepareFrameHumanBone";
import { settleHumanLegAngle } from "../action-preparation/settleHumanLegAngle";
import type { IPreparedLimbGoal } from "../prepared-track-sampling/IPreparedLimbGoal";
import { prepareReadPosedLimb } from "../prepared-track-sampling/prepareReadPosedLimb";
import type { IHumanLegKey } from "./IHumanLegKey";
import type { IHumanLegKeys } from "./IHumanLegKeys";
import type { IHumanLegPlacement } from "./prepare-human-leg-track/IHumanLegPlacement";
import { preparePlacementSwivel } from "./prepare-human-leg-track/preparePlacementSwivel";
import { prepareHumanCurve } from "./prepareHumanCurve";

/**
 * Prepare a leg to close on its ankle in the world or a live support frame.
 *
 * A rocker can supply coupled placement curves and the leg parent's frame.
 * Its swivel then carries the foot's heading through the ankle's hinge limits.
 *
 * @param context The occurrence's body and displayed entry.
 * @param props The track window, ankle keys and optional settling second.
 * @param placement The optional coupled placement and its parent reader.
 *   Both use the track's action clock.
 * @returns The native closed-form limb track.
 */
export function prepareHumanLegTrack(
  context: IAutoMovieMotionHumanActionContext,
  props: IHumanLegKeys,
  placement?: IHumanLegPlacement,
): IAutoMovieMotionHumanPreparedLimb {
  const { body }: IAutoMovieMotionHumanActionContext = context;
  const limb: AutoMovieHumanLimb =
    props.side === "left" ? "leftLeg" : "rightLeg";
  const entered: IPreparedLimbGoal = prepareReadPosedLimb(body, limb)(
    prepareFrameHumanBone(
      body,
      body.chains[limb]!.parent!,
    )(body.poseResolution.read(context.entry.pose)),
    context.entry.pose,
  );
  const swivel: IAutoMovieMotionHumanPreparedCurve = settleHumanLegAngle(
    entered.swivel,
    props,
  );
  const twist: IAutoMovieMotionHumanPreparedCurve = settleHumanLegAngle(
    entered.twist,
    props,
  );
  return {
    type: "limb",
    limb,
    start: props.start,
    end: props.end,
    ...(props.input === undefined ? {} : { input: props.input }),
    position:
      placement?.position ??
      prepareHumanCurve({
        type: "vector",
        keys: props.keys.map(
          (key: IHumanLegKey): AutoMovieEngineMotionKeyCurve.IVectorKey => ({
            type: key.type,
            time: key.time,
            value: key.ankle,
          }),
        ),
      }),
    rotation:
      placement?.rotation ??
      prepareHumanCurve({
        type: "rotation",
        keys: props.keys.map(
          (key: IHumanLegKey): AutoMovieEngineMotionKeyCurve.IRotationKey => ({
            type: key.type,
            time: key.time,
            value: key.rotation,
          }),
        ),
      }),
    swivel:
      placement === undefined
        ? swivel
        : preparePlacementSwivel(body, limb, props, placement, swivel, twist),
    twist,
  };
}
