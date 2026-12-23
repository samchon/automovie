import type { IVertexDeformation } from "../vertex-deformation/IVertexDeformation";
import { DUAL_QUATERNION_DEFORMATION } from "./DUAL_QUATERNION_DEFORMATION";
import { EIGHT_SLOT_DUAL_QUATERNION_DEFORMATION } from "./EIGHT_SLOT_DUAL_QUATERNION_DEFORMATION";
import { EIGHT_SLOT_LINEAR_DEFORMATION } from "./EIGHT_SLOT_LINEAR_DEFORMATION";
import type { ISkinDeformationProps } from "./ISkinDeformationProps";
import { SPARSE_MORPH_DEFORMATION } from "./SPARSE_MORPH_DEFORMATION";

/** List a skin's deformations in evaluation order: morph targets, then skin. */
export function listSkinDeformations(
  props: ISkinDeformationProps,
): readonly IVertexDeformation[] {
  const list: IVertexDeformation[] = [];
  if (props.sparseMorph) list.push(SPARSE_MORPH_DEFORMATION);
  if (props.eightSlot)
    list.push(
      props.dualQuaternion
        ? EIGHT_SLOT_DUAL_QUATERNION_DEFORMATION
        : EIGHT_SLOT_LINEAR_DEFORMATION,
    );
  else if (props.dualQuaternion) list.push(DUAL_QUATERNION_DEFORMATION);
  return list;
}
