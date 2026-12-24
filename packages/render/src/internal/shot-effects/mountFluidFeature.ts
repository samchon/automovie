import type { IAutoMovieCompilerMotion } from "@automovie/compiler";
import type {
  IAutoMovieFluidDomain,
  IAutoMovieFluidFeature,
  IAutoMovieFluidFeatureFrame,
} from "@automovie/interface";
import type * as THREE from "three";

import type { IAutoMovieRenderFilmProduction } from "../../film/IAutoMovieRenderFilmProduction";
import type { IAutoMovieRenderFluidDropsObject } from "../../scene/geometry/IAutoMovieRenderFluidDropsObject";
import type { IAutoMovieRenderFluidSurfaceObject } from "../../scene/geometry/IAutoMovieRenderFluidSurfaceObject";
import { setDrawFault } from "../draw-faults/setDrawFault";
import { createUnstatedMaterial } from "../material-textures/createUnstatedMaterial";
import { buildFluidDrops } from "../soft-surface/buildFluidDrops";
import { buildFluidSurface } from "../soft-surface/buildFluidSurface";
import type { IMountedFluidFeature } from "./IMountedFluidFeature";

/**
 * Bind one fluid feature to its declared domain and material, then build its
 * surface and drops hidden under `group` from step zero. Each built object's
 * release joins `retirements` as soon as it exists.
 *
 * @returns Null for fluid that has no domain or cannot be prepared. The group
 *   names it then by the fault `fluid-undrawn`. Drops are the same matter as
 *   the surface they leave, so both share one material. Where nobody supplies
 *   it, both have the neutral default with the fault `material-missing`.
 */
export function mountFluidFeature(
  physics: Pick<IAutoMovieCompilerMotion["physics"], "fluid">,
  shot: string,
  feature: IAutoMovieFluidFeature,
  declared: IAutoMovieRenderFilmProduction.IShotEffects,
  group: THREE.Group,
  retirements: (() => void)[],
): IMountedFluidFeature | null {
  function leaveOut(reason: string): null {
    setDrawFault(group, {
      code: "fluid-undrawn",
      about: `${shot}/${feature.id}`,
      message: `The fluid "${feature.id}" of the shot "${shot}" is left out: ${reason}`,
    });
    return null;
  }
  const domain: IAutoMovieFluidDomain | undefined = declared.fluidDomains?.find(
    (candidate: IAutoMovieFluidDomain): boolean =>
      candidate.id === feature.domain,
  );
  if (domain === undefined)
    return leaveOut(`the shot declares no fluid domain "${feature.domain}".`);

  const prepared: ReturnType<typeof physics.fluid> = physics.fluid({
    feature,
    domain,
  });
  if (!prepared.success)
    return leaveOut(prepared.errors.map(({ reason }): string => reason).join(" "));
  const reader = prepared.value;
  const opening: ReturnType<typeof reader.read> = reader.read({ time: 0 });
  if (!opening.success)
    return leaveOut(opening.errors.map(({ reason }): string => reason).join(" "));
  const frame: IAutoMovieFluidFeatureFrame = opening.value;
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
    material,
  });
  retirements.push(surface.dispose);
  surface.object.visible = false;
  group.add(surface.object);
  const drops: IAutoMovieRenderFluidDropsObject = buildFluidDrops({
    sample: frame.drops,
    material,
  });
  retirements.push(drops.dispose);
  drops.object.visible = false;
  group.add(drops.object);
  return {
    reader,
    surface,
    drops,
    uploaded: frame.surface,
  };
}
