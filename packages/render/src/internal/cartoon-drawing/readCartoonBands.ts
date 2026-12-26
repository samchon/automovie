import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieColor,
  IAutoMovieRenderStyleBands,
} from "@automovie/interface";
import type * as THREE from "three";

import { clearDrawFaults } from "../draw-faults/clearDrawFaults";
import { setDrawFault } from "../draw-faults/setDrawFault";

/**
 * Admit the declaration once when binding a scene or building a material.
 * Each stop needs one fragment vec4 and one filtered transition per pixel.
 * The style budgets eight such vectors, independent of resolution or depth.
 * Never truncate, merge or sort the requested colours. An unusable declaration
 * falls back to the next level of paint. Report stop count, stops in order,
 * shadow, softness, specular and rim independently on the declaration's owner.
 */
export function readCartoonBands(
  owner: THREE.Scene | THREE.Material,
  bands: IAutoMovieRenderStyleBands | undefined,
): IAutoMovieRenderStyleBands | undefined {
  clearDrawFaults(owner, "cartoon-bands-invalid");
  if (bands === undefined) return undefined;
  let valid: boolean = true;
  function report(problem: string): void {
    valid = false;
    setDrawFault(owner, {
      code: "cartoon-bands-invalid",
      about: problem,
      message: `Invalid cartoon ${problem}. The drawing ignores this set of bands and uses the inherited shading.`,
    });
  }
  const { stops, shadow, softness, specular, rim } = bands;
  if (stops !== undefined && stops !== null) {
    let previous: number = -1;
    if (stops.length === 0 || stops.length > 8)
      report("bands.stops (expected one to eight transitions)");
    else for (let i: number = 0; i < stops.length; ++i) {
      const stop: IAutoMovieRenderStyleBands.IStop = stops[i]!;
      const at: number = Math.fround(stop.at);
      if (unit(stop.at) && at > previous) previous = at;
      else report(`bands.stops[${i}].at (expected strictly increasing GPU cosines in [0, 1])`);
      if (!color(stop.tint)) report(`bands.stops[${i}].tint`);
    }
  }
  if (shadow !== undefined && !color(shadow)) report("bands.shadow");
  if (softness !== undefined && !unit(softness)) report("bands.softness");
  if (specular !== undefined && specular !== null && !unit(specular))
    report("bands.specular");
  if (rim !== undefined && rim !== null) {
    if (!color(rim.color)) report("bands.rim.color");
    if (!unit(rim.strength)) report("bands.rim.strength");
    // A positive power can overflow or round to zero in the GPU uniform.
    const power: number = Math.fround(rim.exponent);
    if (power > 0 && power < Infinity) return valid ? bands : undefined;
    report("bands.rim.exponent");
  }
  return valid ? bands : undefined;
}

function unit(value: number): boolean {
  return value >= 0 && value <= 1;
}

function color(value: IAutoMovieColor): boolean {
  return (
    unit(value.r) &&
    unit(value.g) &&
    unit(value.b) &&
    (value.a === null || unit(value.a)) &&
    (value.hex === null ||
      value.hex.toLowerCase() === AutoMovieGeometryMath.linearColorToSrgbHex(value))
  );
}
