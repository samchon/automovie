import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanPropReader,
} from "@automovie/interface";

/*
 * The struck surface a held stick strikes (a cymbal's `edge`, a drum's `head`):
 * the named `surface` contact of a fixed, still, unarticulated prop whose
 * contact faces straight up at the action's start, within rounding.
 * Parameter read: The struck prop's reader.
 * Parameter id: The surface's contact id.
 * Returns: A reader of the surface, or of none when the prop does not admit a
 * stroke, at the action's start, film seconds.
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
