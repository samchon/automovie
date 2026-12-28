import { AutoMovieGeometryRenderMaterial } from "@automovie/geometry";
import type {
  IAutoMovieMaterial,
  IAutoMovieModelOutputMaterial,
} from "@automovie/interface";

import type { IAutoMovieRenderModelObject } from "../../scene/mesh/IAutoMovieRenderModelObject";
import type { IMaterialInputContext } from "../material-textures/IMaterialInputContext";
import { MATERIAL_INPUTS } from "../material-textures/MATERIAL_INPUTS";
import { isMeshPhysicalMaterial } from "../three-kinds/isMeshPhysicalMaterial";
import type { IDrivenNumber } from "./IDrivenNumber";

/**
 * Prepare the numbers of a material that channels may move.
 *
 * Each is written as the builder of the material writes it, so an opacity below 1 also
 * blends. A share stays between 0 and 1, and an emission is at least 0.
 */
export function prepareMaterialNumbers(
  { stated, drawn }: IAutoMovieRenderModelObject.IMaterial,
): (property: IAutoMovieModelOutputMaterial["property"]) => IDrivenNumber {
  /** The material with the numbers that are drawn now. */
  let now: IAutoMovieMaterial = stated;
  return (property): IDrivenNumber => {
    let last: number = Number.NaN;
    return property === "emission"
      ? {
          rest: 1,
          write: (value): void => {
            const next: number = Math.max(0, value);
            if (Object.is(next, last)) return;
            last = next;
            for (const material of drawn) material.emissiveIntensity = next;
          },
        }
      : {
          rest: stated[property] ?? 0,
          write: (value): void => {
            const next: number = Math.min(1, Math.max(0, value));
            if (Object.is(next, last)) return;
            last = next;
            now = { ...now, [property]: next };
            const context: IMaterialInputContext = {
              material: now,
              alphaMode: AutoMovieGeometryRenderMaterial.alphaMode(now),
              texture: (): null => null,
            };
            for (const material of drawn) {
              if (!isMeshPhysicalMaterial(material)) continue;
              const blended: boolean = material.transparent;
              MATERIAL_INPUTS[property].write?.(material, now[property] ?? 0, context);
              // What transmits light is seen without an opacity too.
              if (property !== "opacity")
                MATERIAL_INPUTS.opacity.write?.(material, now.opacity, context);
              if (material.transparent !== blended) material.needsUpdate = true;
            }
          },
        };
  };
}
