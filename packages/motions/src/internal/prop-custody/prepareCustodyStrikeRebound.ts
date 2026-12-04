import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCustodyDeflect,
  IAutoMovieMotionHumanEffector,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanBeneath } from "../reference-frames/prepareHumanBeneath";
import { prepareHumanFrame } from "../../authoring/internal/prepareHumanFrame";

/** Resolve a prop's authored bounce from one incoming approach and contact normal. */
export function prepareCustodyStrikeRebound(
  context: IAutoMovieMotionHumanActionContext,
  reader: IAutoMovieMotionHumanPropReader,
  effector: IAutoMovieMotionHumanEffector,
  aim: IAutoMovieMotionHumanCustodyDeflect,
  time: number,
): IRebound {
  const restitution: number | undefined =
    aim.restitution ?? reader.prop.body?.restitution;
  if (restitution === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "aim.restitution",
      value: reader.prop.subject,
      reason: "the prop has no normal restitution",
      fix: "give the deflection or the prop a restitution between zero and one",
    });
  AutoMovieMotionHumanRefusal.Bound.within(
    "aim.restitution",
    restitution,
    0,
    1,
  );
  const film: number = context.offset + time;
  const span: number = Math.min(film / 2, 1e-4);
  const approach: IAutoMovieMotionHumanPropReader.IFlightApproach | undefined =
    span > 0 ? reader.flightApproach?.(film, film - span) : undefined;
  if (approach === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "time",
      value: time,
      reason: "the prop has no incoming flight at the strike",
      fix: "place the strike while an earlier launch is still in flight",
    });
  const velocity: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    AutoMovieEngineVector3.subtract(
      approach.frame.position,
      approach.before.position,
    ),
    1 / span,
  );
  const under: ReturnType<typeof prepareHumanBeneath> = prepareHumanBeneath(
    context,
  );
  const impact: IAutoMovieRigidTransform =
    prepareHumanFrame(context, effectorTarget(effector))(under).at(time);
  const normal: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    impact.rotation,
    { x: 0, y: 1, z: 0 },
  );
  const toward: number = AutoMovieEngineVector3.dot(velocity, normal);
  if (toward >= 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "effector",
      value: effector.type,
      reason: "the prop is not traveling into the effector's outward face",
      fix: "face the effector's contact surface into the incoming flight",
    });
  // Bullet btSequentialImpulseConstraintSolver::restitutionCurve (d3afe761)
  // reverses the incoming normal speed and scales that component by restitution.
  return {
    frame: approach.frame,
    velocity: AutoMovieEngineVector3.addScaled(
      velocity,
      normal,
      -(1 + restitution) * toward,
    ),
  };
}

interface IRebound {
  frame: IAutoMovieRigidTransform;
  velocity: IAutoMovieVector3;
}

/** Name the surface on the same posed frame the motion reads elsewhere. */
function effectorTarget(
  effector: IAutoMovieMotionHumanEffector,
): IAutoMovieMotionFrameTarget {
  const side: "Left" | "Right" =
    "side" in effector && effector.side === "right" ? "Right" : "Left";
  switch (effector.type) {
    case "hand":
      return { type: "site", site: `${effector.surface ?? "palm"}${side}` };
    case "foot":
      return { type: "site", site: `${effector.point ?? "sole"}${side}` };
    case "elbow":
    case "forearm":
    case "knee":
    case "shin":
      return { type: "site", site: `${effector.type}${side}` };
    case "pelvis":
      return {
        type: "site",
        site: effector.point === "leftHip"
          ? "hipLeft"
          : effector.point === "rightHip"
            ? "hipRight"
            : "seat",
      };
    case "head":
      return {
        type: "site",
        site: effector.point === "back"
          ? "headBack"
          : (effector.point ?? "forehead"),
      };
    case "back":
      return { type: "site", site: "upperBack" };
    case "chest":
      return { type: "site", site: "sternum" };
    case "held":
      return effector.site === undefined
        ? { type: "held", prop: effector.prop }
        : { type: "site", entity: effector.prop, site: effector.site };
    case "worn":
      return { type: "worn", prop: effector.prop, site: effector.site };
  }
}
