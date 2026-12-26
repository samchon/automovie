import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieRenderStyleInk } from "@automovie/interface";
import type * as THREE from "three";

import { clearDrawFaults } from "../draw-faults/clearDrawFaults";
import { setDrawFault } from "../draw-faults/setDrawFault";

/** Keep every usable override and name each field left to the scene. */
export function readCartoonInk(
  owner: THREE.Material,
  ink: IAutoMovieRenderStyleInk,
): IAutoMovieRenderStyleInk {
  clearDrawFaults(owner, "cartoon-ink-invalid");
  const { color, widthScale, ...switches } = ink;
  const result: IAutoMovieRenderStyleInk = switches;
  if (color !== undefined) {
    if (
      color.r >= 0 && color.r <= 1 && color.g >= 0 && color.g <= 1 &&
      color.b >= 0 && color.b <= 1 &&
      (color.a === null || (color.a >= 0 && color.a <= 1)) &&
      (color.hex === null ||
        color.hex.toLowerCase() === AutoMovieGeometryMath.linearColorToSrgbHex(color))
    ) result.color = color;
    else report("color");
  }
  if (widthScale !== undefined) {
    if (Math.fround(widthScale) > 0 && widthScale < Infinity)
      result.widthScale = widthScale;
    else report("widthScale");
  }
  return result;

  function report(field: keyof IAutoMovieRenderStyleInk): void {
    setDrawFault(owner, {
      code: "cartoon-ink-invalid",
      about: `ink.${field}`,
      message: `Invalid material ink.${field}. The line uses the scene's value for this field.`,
    });
  }
}
