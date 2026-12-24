import type { IVertexDeformation } from "./IVertexDeformation";
import { VERTEX_DEFORMATION_IDENTITIES } from "./VERTEX_DEFORMATION_IDENTITIES";

let next: number = 1;

/**
 * Name a deformation list by its objects, so a pass shares one material between
 * the meshes that hold the same ones. An undeformed mesh is the empty text.
 */
export function identifyVertexDeformations(
  deformations: readonly IVertexDeformation[],
): string {
  return deformations
    .map((deformation: IVertexDeformation): number => {
      let identity: number | undefined =
        VERTEX_DEFORMATION_IDENTITIES.get(deformation);
      if (identity === undefined) {
        identity = next++;
        VERTEX_DEFORMATION_IDENTITIES.set(deformation, identity);
      }
      return identity;
    })
    .join(",");
}
