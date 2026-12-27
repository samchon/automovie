import type { AutoMoviePhysicsSurfaceCrossing } from "../../services/AutoMoviePhysicsSurfaceCrossing";
import type { ICrossingForm } from "./ICrossingForm";
import type { ICrossingShape } from "./ICrossingShape";
import { measureCrossingExtent } from "./measureCrossingExtent";
import { prepareCrossingForm } from "./prepareCrossingForm";

/** Take triangles. Their form waits until something comes near a surface of this shape. */
export function prepareCrossingShape(
  stated: AutoMoviePhysicsSurfaceCrossing.IShapeProps,
): ICrossingShape {
  const { positions, indices }: AutoMoviePhysicsSurfaceCrossing.IShapeProps = stated;
  let form: ICrossingForm | undefined;
  return {
    vertices: positions.length / 3,
    stated,
    extent: measureCrossingExtent(positions, indices),
    form: (): ICrossingForm => (form ??= prepareCrossingForm(positions, indices)),
  };
}
