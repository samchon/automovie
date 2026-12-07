import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffector,
  IAutoMovieMotionHumanEffectorFoot,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanHand,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareOffset as humanHandPrepareOffset } from "../hand-placement/human-hand/prepareOffset";
import { prepareHumanFrame } from "../reference-frames/prepareHumanFrame";
import type { IHumanReachMeasuring as IMeasuring } from "./IHumanReachMeasuring";
import { readHumanReachDistalShare as distalShare } from "./readHumanReachDistalShare";
import { readHumanReachEntryHand as handAtEntry } from "./readHumanReachEntryHand";
import { readHumanReachMiddleBone as middleBone } from "./readHumanReachMiddleBone";
import { readHumanReachSocketName as socketName } from "./readHumanReachSocketName";

/**
 * Where the effector stands on the entry posture, world metres.
 */
export function readHumanReachEntryEffector(
  context: IAutoMovieMotionHumanActionContext,
  props: IMeasuring,
): IAutoMovieVector3 {
  const arm: boolean = props.limb === "leftArm" || props.limb === "rightArm";
  const left: boolean = props.side === "left";
  const effector: IAutoMovieMotionHumanEffector | undefined = props.effector;
  const share: number | undefined = distalShare(effector);
  if (share !== undefined)
    return prepareHumanFrame(context, {
      type: "segment",
      link: middleBone(arm, left),
      share,
    })().at(0).position;
  if (arm && (effector?.type === "held" || effector?.type === "worn"))
    return prepareHumanFrame(
      context,
      effector.site === undefined
        ? { type: "root", entity: effector.prop }
        : { type: "site", entity: effector.prop, site: effector.site },
    )().at(0).position;
  if (arm) {
    const surface: IAutoMovieMotionHumanHand.Surface =
      effector?.type === "hand" ? (effector.surface ?? "palm") : "palm";
    const hand: IAutoMovieRigidTransform = handAtEntry(context, props.side);
    return AutoMovieEngineVector3.add(
      hand.position,
      AutoMovieEngineQuaternion.rotateVector(
        hand.rotation,
        humanHandPrepareOffset(
          context.body,
          props.side,
          surface,
          "relaxed",
        )().point,
      ),
    );
  }
  const point: NonNullable<IAutoMovieMotionHumanEffectorFoot["point"]> =
    effector?.type === "foot" ? (effector.point ?? "sole") : "sole";
  const foot: IAutoMovieMotionHumanEntryState.IFoot = left
    ? context.entry.feet.left
    : context.entry.feet.right;
  return AutoMovieEngineVector3.add(
    foot.ankle,
    AutoMovieEngineQuaternion.rotateVector(
      foot.rotation,
      context.body.surfaces.sockets[socketName(point, props.side)].point,
    ),
  );
}
