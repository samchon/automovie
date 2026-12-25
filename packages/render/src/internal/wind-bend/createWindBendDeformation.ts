import type { IPlacedDeformation } from "../vertex-deformation/IPlacedDeformation";
import { createPlacedDeformation } from "../vertex-deformation/createPlacedDeformation";
import type { IWindBend } from "./IWindBend";
import { WIND_BEND_DEFORMATIONS } from "./WIND_BEND_DEFORMATIONS";
import { WIND_BEND_NORMAL } from "./WIND_BEND_NORMAL";
import { WIND_BEND_POSITION } from "./WIND_BEND_POSITION";
import { WIND_BEND_PREPARE } from "./WIND_BEND_PREPARE";
import { writeWindBendPars } from "./writeWindBendPars";

/**
 * The deformation that turns each leaf about its stem.
 *
 * Its program sums as many gusts as the wind has, so the key names their number.
 * No CPU reader turns the leaves, so inspection reports the mesh within its
 * grown bounds rather than read its rest mesh as the drawn one.
 */
export function createWindBendDeformation(
  bend: IWindBend,
): IPlacedDeformation {
  const gusts: number = bend.uniforms.automovieBendGusts.value.length;
  const deformation: IPlacedDeformation = createPlacedDeformation({
    key: `automovie-wind-bend-${gusts}`,
    uniforms: { ...bend.uniforms },
    declarations: writeWindBendPars(gusts),
    prepare: WIND_BEND_PREPARE,
    normal: WIND_BEND_NORMAL,
    position: WIND_BEND_POSITION,
    bounded: true,
  });
  WIND_BEND_DEFORMATIONS.add(deformation);
  return deformation;
}
