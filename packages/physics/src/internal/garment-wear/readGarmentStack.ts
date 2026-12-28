import type { IGarmentCloth } from "./IGarmentCloth";

/**
 * Plies sharing a strain add their masses and membrane stiffnesses.
 * The square law for a sewn stack lies between free sliding and a solid
 * laminate. The measured thickness already includes every ply.
 */
export function readGarmentStack(
  cloth: IGarmentCloth,
  density: number,
  thickness: number,
  stack: number,
) {
  return {
    thickness,
    density: stack * density,
    stretch: cloth.warp && stack * cloth.warp,
    across: cloth.weft && stack * cloth.weft,
    shear: cloth.shear && stack * cloth.shear,
    bend: stack * stack * cloth.bending,
  };
}
