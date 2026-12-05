import type { IAutoMovieMotionHumanPropReader } from "@automovie/interface";
import type { IHumanMaterialContactSite } from "../../material-contact/geometry/IHumanMaterialContactSite";
import { prepareHumanMaterialContact } from "../../material-contact/site/prepareHumanMaterialContact";

import type { Context as AquaticPostureContext } from "../../aquatic-support/aquatic-posture/Context";
import type { IEdge as IAquaticEdgeEdge } from "./IEdge";

/**
 * Bind the actual receiving deck when the stage declares its perimeter.
 */
export function deck(
  context: AquaticPostureContext,
  edge: IAquaticEdgeEdge,
): IHumanMaterialContactSite | undefined {
  const prop: IAutoMovieMotionHumanPropReader = context.prop(edge.id);
  return (
    prepareHumanMaterialContact(prop, "deckFace")(context.offset) ??
    prepareHumanMaterialContact(prop, "deck")(context.offset)
  );
}
