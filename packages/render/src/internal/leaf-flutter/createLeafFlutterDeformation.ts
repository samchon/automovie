import type { IPlacedDeformation } from "../vertex-deformation/IPlacedDeformation";
import { createPlacedDeformation } from "../vertex-deformation/createPlacedDeformation";
import type { ILeafFlutter } from "./ILeafFlutter";
import { LEAF_FLUTTER_NORMAL } from "./LEAF_FLUTTER_NORMAL";
import { LEAF_FLUTTER_PARS } from "./LEAF_FLUTTER_PARS";
import { LEAF_FLUTTER_PATCH_KEY } from "./LEAF_FLUTTER_PATCH_KEY";
import { LEAF_FLUTTER_POSITION } from "./LEAF_FLUTTER_POSITION";
import { LEAF_FLUTTER_PREPARE } from "./LEAF_FLUTTER_PREPARE";

/**
 * The deformation that turns each leaf about its stem.
 *
 * No CPU reader turns the leaves, so inspection reports the mesh within its
 * grown bounds rather than read its rest mesh as the drawn one.
 */
export function createLeafFlutterDeformation(
  flutter: ILeafFlutter,
): IPlacedDeformation {
  return createPlacedDeformation({
    key: LEAF_FLUTTER_PATCH_KEY,
    uniforms: { ...flutter.uniforms },
    declarations: LEAF_FLUTTER_PARS,
    prepare: LEAF_FLUTTER_PREPARE,
    normal: LEAF_FLUTTER_NORMAL,
    position: LEAF_FLUTTER_POSITION,
    bounded: true,
  });
}
