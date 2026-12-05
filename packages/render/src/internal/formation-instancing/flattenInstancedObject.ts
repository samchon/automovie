import type { IAutoMovieInstancedModelRepresentation } from "./IAutoMovieInstancedModelRepresentation";
import type { IAutoMovieRenderModelObject } from "../../scene/IAutoMovieRenderModelObject";
import { flattenRigidParts } from "./flattenRigidParts";
import { collectSceneMeshes } from "../scene-assembly/collectSceneMeshes";

/**
 * Flatten one already-loaded rigid generated or imported model prototype.
 *
 * The merged geometry is owned by the returned representation. Its material
 * objects remain borrowed from the supplied model and retain the host's
 * lifetime; flattening neither clones nor disposes those materials.
 */
export function flattenInstancedObject(
  built: IAutoMovieRenderModelObject,
  owner: string = "Loaded instanced runtime model",
): IAutoMovieInstancedModelRepresentation<null> {
  built.object.updateMatrixWorld(true);
  return {
    ...flattenRigidParts(collectSceneMeshes(built.object), owner),
    cycle: null,
  };
}
