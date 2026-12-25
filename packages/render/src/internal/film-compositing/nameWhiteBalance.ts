import { AutoMovieFilmResponse } from "@automovie/film";
import type { IAutoMovieFilmOptics } from "@automovie/interface";
import type * as THREE from "three";

import { clearDrawFaults } from "../draw-faults/clearDrawFaults";
import { setDrawFault } from "../draw-faults/setDrawFault";

const CODE: string = "white-balance-bounded";

/** Tell on the scene that its picture is balanced for another white than the optics state. */
export function nameWhiteBalance(
  scene: THREE.Object3D,
  optics: Pick<IAutoMovieFilmOptics, "whiteBalance">,
): void {
  const stated: number | undefined = optics.whiteBalance;
  const [least, most]: readonly [number, number] =
    AutoMovieFilmResponse.PLANCKIAN_RANGE;
  if (stated === undefined || (stated >= least && stated <= most))
    clearDrawFaults(scene, CODE);
  else
    setDrawFault(scene, {
      code: CODE,
      message: `The white balance of ${stated} K lies outside ${least} to ${most} K, so the picture is balanced for ${stated < least ? least : most} K.`,
    });
}
