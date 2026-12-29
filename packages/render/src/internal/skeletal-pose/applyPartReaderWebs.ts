import type {
  IAutoMovieError,
  IAutoMovieMesh,
  IAutoMoviePartReader,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieRenderShapeUpdate } from "../../scene/geometry/IAutoMovieRenderShapeUpdate";
import type { IAutoMovieRenderModelObject } from "../../scene/mesh/IAutoMovieRenderModelObject";
import { bindCollisionIntangible } from "../collision-inspection/bindCollisionIntangible";
import { clearDrawFaults } from "../draw-faults/clearDrawFaults";
import { setDrawFault } from "../draw-faults/setDrawFault";
import { isMesh } from "../three-kinds/isMesh";

/**
 * Evaluate compiled drawn-only webs from a prepared part-model reader at the
 * supplied control values and update the matching parts of one model instance
 * in place (#8841).
 *
 * Marks every updated web mesh collision-intangible so collision collectors
 * never treat drawn-only webs as physical solids, and routes changed vertex
 * positions and normals through the instance's `applyShape` writer for
 * detached ownership and partial GPU buffer uploads. Preserves every error and
 * warning returned by `reader.webs(values)`.
 */
export function applyPartReaderWebs(
  modelId: string,
  built: Pick<IAutoMovieRenderModelObject, "object" | "parts">,
  shapeFn: (shape: IAutoMovieRenderShapeUpdate) => void,
  reader: Pick<IAutoMoviePartReader, "webs">,
  values: Readonly<Record<string, number>>,
  onDiagnostics?: IAutoMovieRenderShapeUpdate["onDiagnostics"],
): IAutoMovieResult<
  Readonly<Record<string, IAutoMovieMesh>>,
  IAutoMovieError,
  Readonly<Record<string, IAutoMovieMesh>> | null
> {
  if (reader.webs === undefined) return { success: true, value: {} };
  const evaluated = reader.webs(values);
  if (evaluated.value === null) return evaluated;

  clearDrawFaults(built.object, "web-missing");
  const positions: Map<string, ArrayLike<number>> = new Map();
  const normals: Map<string, ArrayLike<number>> = new Map();
  for (const [partId, mesh] of Object.entries(evaluated.value)) {
    const node = built.parts.get(partId);
    if (node === undefined || !isMesh(node)) {
      setDrawFault(built.object, {
        code: "web-missing",
        about: partId,
        message: `The model "${modelId}" has no drawn mesh part "${partId}" for the posed web.`,
      });
      continue;
    }
    bindCollisionIntangible(node);
    positions.set(partId, mesh.positions);
    if (mesh.normals !== null) normals.set(partId, mesh.normals);
  }

  if (positions.size > 0 || onDiagnostics !== undefined) {
    shapeFn({
      ...(positions.size > 0 ? { positions } : {}),
      ...(normals.size > 0 ? { normals } : {}),
      ...(onDiagnostics !== undefined ? { onDiagnostics } : {}),
    });
  }
  return evaluated;
}
