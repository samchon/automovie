import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanPropReader,
} from "@automovie/interface";

/**
 * Read the fixed, upright strike surface at a film second.
 *
 * The prop must be still and unarticulated. The surface normal must face
 * upward within 1e-9 at the requested second.
 */
export function prepareStruckSurface(
  read: IAutoMovieMotionHumanPropReader,
  id: string,
): (t: number) => IAutoMovieAffordance | undefined {
  const surface: IAutoMovieAffordance | undefined = read.prop.affordances?.find(
    (a: IAutoMovieAffordance): boolean => a.id === id && a.kind === "surface",
  );
  if (
    surface === undefined ||
    read.prop.fixed !== true ||
    read.prop.motion !== undefined ||
    read.prop.point !== undefined ||
    (read.prop.hasArticulations ?? read.prop.articulate !== undefined)
  )
    return (): undefined => undefined;
  return (t: number): IAutoMovieAffordance | undefined =>
    AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.multiply(
        read.frame(t).rotation,
        surface.frame.rotation,
      ),
      { x: 0, y: 1, z: 0 },
    ).y <
    1 - 1e-9
      ? undefined
      : surface;
}
