import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffector,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanFrame } from "../../../authoring/AutoMovieMotionHumanFrame";

/**
 * A held prop's line from one site to another, a unit vector in the holding
 * hand's frame at the entry.
 */
export function heldLine(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  prop: string,
  axis: IAutoMovieMotionHumanEffector.IAxis,
): IAutoMovieVector3 {
  function site(id: string): IAutoMovieVector3 {
    return AutoMovieMotionHumanFrame.prepareAt(context, {
      target: { type: "site", entity: prop, site: id },
    })(0).position;
  }
  const hand: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.prepareAt(
    context,
    {
      target: {
        type: "link",
        link: side === "left" ? "leftHand" : "rightHand",
      },
    },
  )(0);
  return AutoMovieEngineVector3.normalize(
    AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.inverse(hand.rotation),
      AutoMovieEngineVector3.subtract(site(axis.to), site(axis.from)),
    ),
  );
}
