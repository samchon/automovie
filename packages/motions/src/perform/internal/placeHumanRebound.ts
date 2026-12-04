import {
  AutoMovieEngineGravity,
  AutoMovieEngineRigidTransform,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionPropLaunch,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanCustodyRebound } from "../../compose/internal/prepareHumanCustodyRebound";
import { prepareHumanCustodyReboundBall } from "../../compose/internal/prepareHumanCustodyReboundBall";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import {
  prepareHumanPerformanceHand,
} from "../../internal/human-performance-reading/prepareHumanPerformanceHand";

/** Fit a planned one-floor rebound between the actual displayed attachments. */
export function placeHumanRebound(
  self: IAutoMovieMotionHumanPerformanceState,
  prop: IAutoMovieMotionHumanProp,
  launch: IAutoMovieMotionPropLaunch,
  aim: IAutoMovieMotionPropLaunch.IRebound,
  { subject, from, to, shown }: IReboundContact,
): IAutoMovieVector3 {
  const receiver: IAutoMovieRigidTransform =
    prepareHumanPerformanceHand(self, subject, aim.side)(to);
  const returned: IAutoMovieRigidTransform =
    AutoMovieEngineRigidTransform.prepareCompose(receiver)(aim.grip);
  const sphere: IAutoMovieMotionPropLaunch.ISphere | undefined = launch.sphere;
  const origin: IAutoMovieVector3 = sphere === undefined
    ? shown.position
    : AutoMovieEngineRigidTransform.preparePoint(shown)(sphere.centre);
  const destination: IAutoMovieVector3 = sphere === undefined
    ? returned.position
    : AutoMovieEngineRigidTransform.preparePoint(returned)(sphere.centre);
  const velocity: IAutoMovieVector3 | undefined = prepareHumanCustodyRebound(
    aim.floor,
    aim.restitution,
    AutoMovieEngineGravity.STANDARD,
    sphere === undefined
      ? undefined
      : prepareHumanCustodyReboundBall(prop.body, sphere)(sphere.radius),
  )(origin, destination, to - from);
  if (velocity === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "aim.at",
      value: aim.time,
      reason: "the displayed release or receiving grip is below the rebound surface",
      fix: "release and receive the prop above the stated level surface",
    });
  return velocity;
}

interface IReboundContact {
  subject: string;
  from: number;
  to: number;
  shown: IAutoMovieRigidTransform;
}
