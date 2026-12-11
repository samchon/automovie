import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffector,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanFrame } from "../../../authoring/AutoMovieMotionHumanFrame";
import { readHumanValidation } from "../../human-refusal-diagnostics/readHumanValidation";

/**
 * A held prop's line from one site to another, a unit vector in the holding
 * hand's frame at the entry.
 */
export function heldLine(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  prop: string,
  axis: IAutoMovieMotionHumanEffector.IAxis,
): IAutoMovieResult<IAutoMovieVector3, IAutoMovieMotionError, null> {
  function site(id: string): IAutoMovieResult<IAutoMovieVector3, IAutoMovieMotionError, null> {
    return readHumanValidation(context, (): IAutoMovieVector3 => AutoMovieMotionHumanFrame.prepareAt(context, {
      target: { type: "site", entity: prop, site: id },
    })(0).position);
  }
  const hand: IAutoMovieResult<IAutoMovieRigidTransform, IAutoMovieMotionError, null> = readHumanValidation(
    context,
    (): IAutoMovieRigidTransform => AutoMovieMotionHumanFrame.prepareAt(context, {
      target: {
        type: "link",
        link: side === "left" ? "leftHand" : "rightHand",
      },
    })(0),
  );
  if (!hand.success) return hand;
  const to: ReturnType<typeof site> = site(axis.to);
  if (!to.success) return to;
  const from: ReturnType<typeof site> = site(axis.from);
  if (!from.success) return from;
  return { success: true, value: AutoMovieEngineVector3.normalize(
    AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.inverse(hand.value.rotation),
      AutoMovieEngineVector3.subtract(to.value, from.value),
    ),
  ) };
}
