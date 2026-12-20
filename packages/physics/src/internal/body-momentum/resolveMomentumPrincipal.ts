import { AutoMovieGeometryPhysicalMassPropertiesOperations } from "@automovie/geometry";
import type { IAutoMoviePrincipalTensorFrame } from "@automovie/interface";

const physicalPrincipalAxes = AutoMovieGeometryPhysicalMassPropertiesOperations.physicalPrincipalAxes;

export function resolveMomentumPrincipal(
  tensor: readonly (readonly number[])[],
): IAutoMoviePrincipalTensorFrame {
  return physicalPrincipalAxes(
    tensor.map((row: readonly number[]): number[] => [...row]),
  );
}
