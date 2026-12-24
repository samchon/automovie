import type { IAutoMovieCompilerMotion } from "@automovie/compiler";
import type {
  IAutoMovieFluidDomain,
  IAutoMovieWaterFeature,
  IAutoMovieWaterFeatureFrame,
} from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderFilmProduction } from "../../film/IAutoMovieRenderFilmProduction";
import type { IAutoMovieRenderFluidSprayObject } from "../../scene/geometry/IAutoMovieRenderFluidSprayObject";
import type { IAutoMovieRenderFluidSurfaceObject } from "../../scene/geometry/IAutoMovieRenderFluidSurfaceObject";
import { setDrawFault } from "../draw-faults/setDrawFault";
import { createUnstatedMaterial } from "../material-textures/createUnstatedMaterial";
import { buildFluidSpray } from "../soft-surface/buildFluidSpray";
import { buildFluidSurface } from "../soft-surface/buildFluidSurface";
import type { IMountedWaterFeature } from "./IMountedWaterFeature";

/**
 * Bind one water feature to its declared domain and material, then build its
 * surface and spray hidden under `group` from step zero. Each built object's
 * release joins `retirements` as soon as it exists.
 *
 * @returns Null for water that has no domain or cannot be prepared. The group
 *   names it then by the fault `water-undrawn`. Drops are the same matter as
 *   the surface they leave, so both share one material. Where nobody supplies
 *   it, both have the neutral default with the fault `material-missing`.
 */
export function mountWaterFeature(
  physics: Pick<IAutoMovieCompilerMotion["physics"], "water">,
  shot: string,
  feature: IAutoMovieWaterFeature,
  declared: IAutoMovieRenderFilmProduction.IShotEffects,
  group: THREE.Group,
  retirements: (() => void)[],
): IMountedWaterFeature | null {
  function leaveOut(reason: string): null {
    setDrawFault(group, {
      code: "water-undrawn",
      about: `${shot}/${feature.id}`,
      message: `The water "${feature.id}" of the shot "${shot}" is left out: ${reason}`,
    });
    return null;
  }
  const domain: IAutoMovieFluidDomain | undefined = declared.fluidDomains?.find(
    (candidate: IAutoMovieFluidDomain): boolean =>
      candidate.id === feature.domain,
  );
  if (domain === undefined)
    return leaveOut(`the shot declares no fluid domain "${feature.domain}".`);

  const prepared: ReturnType<typeof physics.water> = physics.water({
    feature,
    domain,
  });
  if (!prepared.success)
    return leaveOut(prepared.errors.map(({ reason }): string => reason).join(" "));
  const reader = prepared.value;
  const opening: ReturnType<typeof reader.read> = reader.read({ time: 0 });
  if (!opening.success)
    return leaveOut(opening.errors.map(({ reason }): string => reason).join(" "));
  const frame: IAutoMovieWaterFeatureFrame = opening.value;
  let material: THREE.Material | undefined = declared.materials?.resolve(
    feature.material,
  );
  if (material === undefined) {
    const unstated: THREE.Material = createUnstatedMaterial(
      `The liquid "${feature.id}" of the shot "${shot}"${feature.material === null ? "" : `, which cites "${feature.material}",`}`,
    );
    retirements.push((): void => unstated.dispose());
    material = unstated;
  }
  const surface: IAutoMovieRenderFluidSurfaceObject = buildFluidSurface({
    surface: frame.surface,
    mode: feature.mode,
    material,
  });
  retirements.push(surface.dispose);
  surface.object.visible = false;
  group.add(surface.object);
  const spray: IAutoMovieRenderFluidSprayObject = buildFluidSpray({
    sample: frame.spray,
    material,
  });
  retirements.push(spray.dispose);
  spray.object.visible = false;
  group.add(spray.object);
  const grid: IAutoMovieFluidDomain["grid"] = domain.grid;
  return {
    reader,
    surface,
    spray,
    centre: new THREE.Vector3(
      grid.origin.x + (grid.columns * grid.cellX) / 2,
      grid.origin.y,
      grid.origin.z + (grid.rows * grid.cellZ) / 2,
    ),
    uploaded: frame.surface,
  };
}
