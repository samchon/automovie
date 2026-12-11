import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCustodyDeflect,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanEffector,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionPropLaunch,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanDefaults } from "../../authoring/AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanBeneath } from "../reference-frames/prepareHumanBeneath";
import { prepareHumanFrame } from "../reference-frames/prepareHumanFrame";

/** Resolve a prop's authored bounce from one incoming approach and contact normal. */
export function prepareCustodyStrikeRebound(
  context: IAutoMovieMotionHumanActionContext,
  reader: IAutoMovieMotionHumanPropReader,
  effector: IAutoMovieMotionHumanEffector,
  aim: IAutoMovieMotionHumanCustodyDeflect,
  time: number,
  sphere: IAutoMovieMotionPropLaunch.ISphere | undefined,
): IRebound {
  if (aim.contact === "sphere" && sphere === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "aim.contact",
      value: reader.prop.subject,
      reason: "the struck prop needs a single portable sphere collider",
      fix: "strike a loose ball with one spherical collider",
    });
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
  const contact: IAutoMovieMotionHumanDefault.IUse | undefined =
    aim.contact === "sphere" && sphere !== undefined
      ? admitSphereContact(
          context,
          approach.frame,
          impact.position,
          normal,
          sphere,
        )
      : undefined;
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
    ...(contact === undefined ? {} : { contact }),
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
  contact?: IAutoMovieMotionHumanDefault.IUse;
}

/** A tangent sphere's centre is exactly one radius out along the face normal. */
function admitSphereContact(
  context: IAutoMovieMotionHumanActionContext,
  frame: IAutoMovieRigidTransform,
  point: IAutoMovieVector3,
  normal: IAutoMovieVector3,
  sphere: IAutoMovieMotionPropLaunch.ISphere,
): IAutoMovieMotionHumanDefault.IUse {
  const tolerance: IAutoMovieMotionHumanDefault.INumbered =
    AutoMovieMotionHumanDefaults.number(context, { key: "contact.point" });
  const centre: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    frame.position,
    AutoMovieEngineQuaternion.rotateVector(frame.rotation, sphere.centre),
  );
  const expected: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
    point,
    normal,
    sphere.radius,
  );
  const error: number = AutoMovieEngineVector3.distance(centre, expected);
  if (!(error <= tolerance.value))
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "aim.contact",
      value: error,
      feasible: { kind: "range", minimum: 0, maximum: tolerance.value, unit: "m" },
      reason: "the ball's collider is away from the effector's tangent point",
      fix: "bring the ball and effector together at the authored impact second",
    });
  return tolerance.use;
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
