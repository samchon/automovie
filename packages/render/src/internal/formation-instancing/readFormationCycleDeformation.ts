import type { IAutoMovieRenderFormationCycle } from "../../scene/formation/IAutoMovieRenderFormationCycle";
import type { IPlacedDeformation } from "../vertex-deformation/IPlacedDeformation";
import { createPlacedDeformation } from "../vertex-deformation/createPlacedDeformation";
import { CYCLE_PARS } from "./CYCLE_PARS";
import { FORMATION_CYCLE_DEFORMATIONS } from "./FORMATION_CYCLE_DEFORMATIONS";
import { FORMATION_CYCLE_PATCHES } from "./FORMATION_CYCLE_PATCHES";
import { FORMATION_CYCLE_PATCH_KEY } from "./FORMATION_CYCLE_PATCH_KEY";

/**
 * The deformation that places a member's vertices at its own cycle position.
 *
 * The transform is applied in model space, before three's own instancing step
 * consumes `transformed`, so the member is posed and then placed rather than
 * the other way round. Normals are turned by the same matrix.
 *
 * The bake stores affine part transforms in three Float32 texture rows.
 * Interpolation blends adjacent matrices, so rotations are approximated and
 * can lose orthogonality between samples.
 */
export function readFormationCycleDeformation(
  cycle: IAutoMovieRenderFormationCycle,
): IPlacedDeformation {
  const made: IPlacedDeformation | undefined =
    FORMATION_CYCLE_DEFORMATIONS.get(cycle);
  if (made !== undefined) return made;
  const deformation: IPlacedDeformation = createPlacedDeformation({
    key: FORMATION_CYCLE_PATCH_KEY,
    uniforms: { ...cycle.uniforms },
    declarations: CYCLE_PARS,
    prepare: "mat4 automovieCycle = automovieCycleMatrix();",
    normal: "objectNormal = mat3(automovieCycle) * objectNormal;",
    position: "transformed = (automovieCycle * vec4(transformed, 1.0)).xyz;",
    bounded: false,
  });
  FORMATION_CYCLE_PATCHES.add(deformation.patch);
  FORMATION_CYCLE_DEFORMATIONS.set(cycle, deformation);
  return deformation;
}
