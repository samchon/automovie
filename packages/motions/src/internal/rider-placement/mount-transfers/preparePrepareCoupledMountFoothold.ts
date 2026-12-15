import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
} from "@automovie/interface";

import type { IPrepareMountMaterialSeatContext } from "./IPrepareMountMaterialSeatContext";
import type { ITread } from "./ITread";
import { sameMountMaterial } from "./sameMountMaterial";
import { tread } from "./tread";

/*
 * Prepared mounted pose and its associated contact goals.
 */
/**
 * Whether one side's tread admits the settled rider's level foot: the same
 * finite bearing check the fit makes before it publishes any support, its
 * ball on the tread inside the iron and clear of every other solid of the
 * mount.
 * Parameter body: The measured rider.
 * Parameter pose: The nominal rider resolved before hanging either iron.
 * Parameter side: The tread's side.
 * Returns: The bearing foothold, if any, on the given material.
 */
export function preparePrepareCoupledMountFoothold(
  body: IAutoMovieMotionHumanBody,
  pose: IAutoMoviePose,
  side: AutoMovieHumanSide,
): (support: IPrepareMountMaterialSeatContext) => ITread | undefined {
  let admitted: ITread | undefined;
  let material: IPrepareMountMaterialSeatContext | undefined;
  return (support: IPrepareMountMaterialSeatContext): ITread | undefined => {
    // The coupled fit can take the swing's bearing witness only if
    // hanging the other iron left the entire collision scene unchanged.
    if (material !== undefined && sameMountMaterial(material, support))
      return admitted;
    const found: ITread | undefined = tread(body, support, pose, side);
    if (found !== undefined) {
      material = support;
      admitted = found;
    }
    return found;
  };
}
