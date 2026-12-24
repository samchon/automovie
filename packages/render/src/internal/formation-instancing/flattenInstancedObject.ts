import type {
  IAutoMovieConstraintError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieRenderModelObject } from "../../scene/mesh/IAutoMovieRenderModelObject";
import { collectSceneMeshes } from "../scene-assembly/collectSceneMeshes";
import type { IInstancedModelRepresentation } from "./IInstancedModelRepresentation";
import { flattenRigidParts } from "./flattenRigidParts";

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
  path?: string,
): IAutoMovieResult<IInstancedModelRepresentation<null>, IAutoMovieConstraintError, IInstancedModelRepresentation<null> | null> {
  built.object.updateMatrixWorld(true);
  const flattened: ReturnType<typeof flattenRigidParts> =
    flattenRigidParts(
      collectSceneMeshes(built.object),
      owner,
      path,
      built.parts,
    );
  const value: IInstancedModelRepresentation<null> | null =
    flattened.value === null ? null : { ...flattened.value, cycle: null };
  if (!flattened.success) return { ...flattened, value };
  return { success: true, value: { ...flattened.value, cycle: null } };
}
