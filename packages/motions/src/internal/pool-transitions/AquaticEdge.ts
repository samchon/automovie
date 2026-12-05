import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { IAutoMovieAffordance, IAutoMovieMotionHumanPropReader, IAutoMovieRigidTransform } from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { Context as AquaticPostureContext } from "../aquatic-support/aquatic-posture/Context";
import type { IEdge as IAquaticEdgeEdge } from "./aquatic-edge/IEdge";

/**
 * The performance's named pool edge at the action's start.
 * When no support is named, or it declares no edge.
 */
export function AquaticEdge(
  context: AquaticPostureContext,
): IAquaticEdgeEdge {
  const id: string | undefined = context.params.support;
  if (id === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "support",
      value: null,
      reason: "an exit is made over a named edge",
      fix: "give the pool edge's subject id in support",
    });
  const edge: IAutoMovieMotionHumanPropReader = context.prop(id);
  const frame: IAutoMovieRigidTransform = edge.frame(context.offset);
  const contact: IAutoMovieAffordance | undefined = (
    edge.prop.affordances ?? []
  ).find((a: IAutoMovieAffordance): boolean => a.id === "edge");
  if (contact === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "support",
      value: id,
      reason: "the support declares no edge",
      fix: "use a pool edge with an `edge` contact",
    });
  return {
    id,
    lip: AutoMovieEngineVector3.add(
      frame.position,
      AutoMovieEngineQuaternion.rotateVector(
        frame.rotation,
        contact.frame.translation,
      ),
    ),
    out: AutoMovieEngineQuaternion.rotateVector(frame.rotation, {
      x: 0,
      y: 0,
      z: 1,
    }),
    across: AutoMovieEngineQuaternion.rotateVector(frame.rotation, {
      x: 1,
      y: 0,
      z: 0,
    }),
  };
}
