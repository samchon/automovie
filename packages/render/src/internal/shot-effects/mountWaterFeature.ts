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
import { buildFluidSpray } from "../soft-surface/buildFluidSpray";
import { buildFluidSurface } from "../soft-surface/buildFluidSurface";
import type { IMountedWaterFeature } from "./IMountedWaterFeature";

/**
 * Bind one water feature to its declared domain and material, then build its
 * surface and spray hidden under `group` from step zero. Each built object's
 * release joins `retirements` as soon as it exists.
 */
export function mountWaterFeature(
  physics: Pick<IAutoMovieCompilerMotion["physics"], "water">,
  shot: string,
  feature: IAutoMovieWaterFeature,
  declared: IAutoMovieRenderFilmProduction.IShotEffects,
  group: THREE.Group,
  retirements: (() => void)[],
): IMountedWaterFeature {
  const domain: IAutoMovieFluidDomain | undefined = declared.fluidDomains?.find(
    (candidate: IAutoMovieFluidDomain): boolean =>
      candidate.id === feature.domain,
  );
  if (domain === undefined)
    throw new Error(
      `Water feature "${feature.id}" of shot "${shot}" binds fluid domain "${feature.domain}", which the shot does not declare.`,
    );
  if (feature.material !== null && declared.materials === undefined)
    throw new Error(
      `Water feature "${feature.id}" of shot "${shot}" names material "${feature.material}", but the shot supplies no material library.`,
    );
  const material: THREE.Material | undefined = declared.materials?.resolve(
    feature.material,
  );
  const prepared: ReturnType<typeof physics.water> = physics.water({ feature, domain });
  if (!prepared.success)
    throw new Error(`Cannot prepare water "${feature.id}" in shot "${shot}"`, { cause: prepared.errors });
  const reader = prepared.value;
  const opening: ReturnType<typeof reader.read> = reader.read({ time: 0 });
  if (!opening.success)
    throw new Error(`Cannot open water "${feature.id}" in shot "${shot}"`, { cause: opening.errors });
  const frame: IAutoMovieWaterFeatureFrame = opening.value;
  const surface: IAutoMovieRenderFluidSurfaceObject = buildFluidSurface({
    surface: frame.surface,
    mode: feature.mode,
    ...(material === undefined ? {} : { material }),
  });
  retirements.push(surface.dispose);
  surface.object.visible = false;
  group.add(surface.object);
  const spray: IAutoMovieRenderFluidSprayObject = buildFluidSpray({
    sample: frame.spray,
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
