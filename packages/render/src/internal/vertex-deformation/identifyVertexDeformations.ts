import type { IVertexDeformation } from "./IVertexDeformation";

/**
 * Name a deformation list by its objects within one owner's identity table, so
 * a pass shares one material between meshes holding the same deformations. An
 * undeformed mesh is the empty string.
 */
export function identifyVertexDeformations(
  deformations: readonly IVertexDeformation[],
  identities: Map<IVertexDeformation, number>,
): string {
  return deformations
    .map((deformation: IVertexDeformation): number => {
      let identity: number | undefined = identities.get(deformation);
      if (identity === undefined) {
        identity = identities.size + 1;
        identities.set(deformation, identity);
      }
      return identity;
    })
    .join(",");
}
