import { AutoMovieEngineQuaternion, AutoMovieEngineRigidTransform, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3, IAutoMovieMotionHumanPropReader, IAutoMovieAffordance, IAutoMovieQuaternion, IAutoMovieRigidTransform } from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { HUMAN_MATERIAL_CONTACT_NORMAL } from "../../material-contact/geometry/HUMAN_MATERIAL_CONTACT_NORMAL";

import type { Context as AquaticPostureContext } from "../../aquatic-support/aquatic-posture/Context";
import type { IEdge as IAquaticPoolEdge } from "./IEdge";
import type { ISurface as IHumanSupportStepPlantsSurface } from "../../carrier-support/human-support-step-plants/ISurface";

/**
 * Bind the named wall face and the starting distance of the swimmer's lane.
 */
export function laneEdge(
  context: AquaticPostureContext,
  support: string,
  forward: IAutoMovieVector3,
): IAquaticPoolEdge {
  const reader: IAutoMovieMotionHumanPropReader = context.prop(support);
  const contacts: readonly IAutoMovieAffordance[] =
    reader.prop.affordances ?? [];
  const found: IAutoMovieAffordance | undefined =
    contacts.find(
      (item: IAutoMovieAffordance): boolean =>
        item.id === "wall" && item.kind === "surface",
    ) ??
    contacts.find(
      (item: IAutoMovieAffordance): boolean =>
        item.id === "edge" && item.kind === "ledge",
    );
  function refuse(): AutoMovieMotionHumanRefusal {
    return new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "support",
      value: support,
      reason:
        "the pool end wall needs a level edge across and facing the swimmer's lane",
      fix: "align the end wall perpendicularly to the lane with enough span for both contacts",
    });
  }
  if (found === undefined) throw refuse();
  // Bound after narrowing: the hoisted `face` below reads it.
  const named: IAutoMovieAffordance = found;
  const legacy: boolean = named.kind === "ledge";
  const width: number = named.width ?? named.length ?? Infinity;
  const depth: number = named.depth ?? Infinity;
  const edgeToFace: IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(90);
  const carry = AutoMovieEngineRigidTransform.prepareParent({
    position: named.frame.translation,
    rotation: named.frame.rotation,
  });
  const site = reader.prepareSite?.(named.id);
  function face(t: number): IHumanSupportStepPlantsSurface {
    const filmTime: number = context.offset + t;
    const frame: IAutoMovieRigidTransform =
      site?.(filmTime) ?? carry(reader.frame(filmTime));
    return {
      origin: frame.position,
      rotation: legacy
        ? AutoMovieEngineQuaternion.multiply(frame.rotation, edgeToFace)
        : frame.rotation,
      width,
      depth,
    };
  }
  const opening: IHumanSupportStepPlantsSurface = face(0);
  const along: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    opening.rotation,
    {
      x: 1,
      y: 0,
      z: 0,
    },
  );
  const normal: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    opening.rotation,
    HUMAN_MATERIAL_CONTACT_NORMAL,
  );
  const delta: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    opening.origin,
    context.entry.posture.root,
  );
  const offset: number = Math.abs(AutoMovieEngineVector3.dot(delta, along));

  // The authored turn keeps both contacts at one lane depth, which requires
  // the wall plane to face the swimmer. Allow rotation roundoff.
  if (
    offset >= width / 2 ||
    Math.abs(along.y) > 1e-8 ||
    AutoMovieEngineVector3.dot(normal, forward) > -1 + 1e-8
  )
    throw refuse();
  return {
    distance: AutoMovieEngineVector3.dot(delta, forward),
    point: named.id,
    face,
  };
}
