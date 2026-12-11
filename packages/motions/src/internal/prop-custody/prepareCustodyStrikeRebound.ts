import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanCustodyDeflect,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { UP } from "../reference-frames/UP";
import { prepareCustodyImpactFrame } from "./prepareCustodyImpactFrame";
import { createHumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";
import { HumanMotionBound } from "../human-refusal-diagnostics/HumanMotionBound";

/** Resolve a prop's authored bounce from one incoming approach and contact normal. */
export function prepareCustodyStrikeRebound(
  context: IAutoMovieMotionHumanActionContext,
  reader: IAutoMovieMotionHumanPropReader,
  effector: IAutoMovieMotionHumanCustody.StrikeEffector,
  aim: IAutoMovieMotionHumanCustodyDeflect,
  time: number,
  hand?: AutoMovieHumanSide,
): IRebound {
  const restitution: number | undefined =
    aim.restitution ?? reader.prop.body?.restitution;
  if (restitution === undefined)
    throw createHumanMotionAbort({
      kind: "affordance",
      axis: "aim.restitution",
      value: reader.prop.subject,
      reason: "the prop has no normal restitution",
      fix: "give the deflection or the prop a restitution between zero and one",
    });
  HumanMotionBound.within(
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
    throw createHumanMotionAbort({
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
  const impact: IAutoMovieRigidTransform =
    prepareCustodyImpactFrame(context, effector, time, hand);
  const normal: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    impact.rotation,
    UP,
  );
  const toward: number = AutoMovieEngineVector3.dot(velocity, normal);
  if (toward >= 0)
    throw createHumanMotionAbort({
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
    impact,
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
  impact: IAutoMovieRigidTransform;
}
