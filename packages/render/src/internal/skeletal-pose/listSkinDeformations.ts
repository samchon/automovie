import type { IVertexDeformation } from "../vertex-deformation/IVertexDeformation";
import { DUAL_QUATERNION_DEFORMATION } from "./DUAL_QUATERNION_DEFORMATION";
import type { ISkinDeformationProps } from "./ISkinDeformationProps";
import { SKIN_NORMAL_DEFORMATION } from "./SKIN_NORMAL_DEFORMATION";
import { SKIN_REST_DEFORMATION } from "./SKIN_REST_DEFORMATION";
import { SPARSE_MORPH_DEFORMATION } from "./SPARSE_MORPH_DEFORMATION";

/**
 * List a skin's deformations in evaluation order: morph targets, then skin. The
 * last one installed is the first of the list, so the normal of the posed surface
 * replaces the one that a blend brings.
 */
export function listSkinDeformations(
  props: ISkinDeformationProps,
): readonly IVertexDeformation[] {
  const list: IVertexDeformation[] = [];
  if (props.sparseMorph) list.push(SPARSE_MORPH_DEFORMATION);
  if (props.skinSlopes) list.push(SKIN_NORMAL_DEFORMATION);
  if (props.skinRest) list.push(SKIN_REST_DEFORMATION);
  if (props.dualQuaternion) list.push(DUAL_QUATERNION_DEFORMATION);
  return list;
}
