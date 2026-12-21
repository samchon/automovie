import { AutoMovieGeometryResultOperations } from "@automovie/geometry";
import type {
  IAutoMovieGarmentFabric,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMoviePhysicsGarmentFabric as Fabric } from "../../garment/AutoMoviePhysicsGarmentFabric";
import type { IFabricBend } from "./IFabricBend";
import type { IFabricCurvature } from "./IFabricCurvature";
import type { IFabricElement } from "./IFabricElement";
import { prepareFabricPotential } from "./prepareFabricPotential";

const refuseGeometry = AutoMovieGeometryResultOperations.refuseGeometry;

export function measureFabric(
  fabric: IAutoMovieGarmentFabric,
  count: number,
  elements: readonly IFabricElement[],
  bends: readonly IFabricBend[],
  curvature: readonly IFabricCurvature[][],
  boundary: readonly boolean[],
  positions: readonly IAutoMovieVector3[],
  normals: readonly IAutoMovieVector3[],
): Fabric.Result<Fabric.IMeasurement> {
  if (positions.length !== count || normals.length !== elements.length)
    return refuseGeometry("measurement", "Missing positions or reference normals");
  const metrics: Fabric.IMetric[] = [];
  const xyz: Float64Array = new Float64Array(count * 3);
  const gradient: Float64Array = new Float64Array(count * 3);
  for (const [i, p] of positions.entries()) {
    xyz[3 * i] = p.x;
    xyz[3 * i + 1] = p.y;
    xyz[3 * i + 2] = p.z;
  }
  const result = prepareFabricPotential(fabric, count, elements, bends, curvature, boundary,
    { normals, metrics }).evaluate(xyz, gradient);
  if (!result.success) return result;
  const reactions = positions.map(
    (_, i): IAutoMovieVector3 => ({
      x: gradient[3 * i]!,
      y: gradient[3 * i + 1]!,
      z: gradient[3 * i + 2]!,
    }),
  );
  return { success: true, value: { ...result.value, metrics, reactions } };
}
