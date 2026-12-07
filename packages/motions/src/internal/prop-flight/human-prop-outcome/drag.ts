import type {
  IAutoMovieBody,
  IAutoMovieMotionHumanProp,
  IAutoMovieProjectile,
} from "@automovie/interface";

/**
 * The quadratic drag a prop's body declares (`IAutoMovieBody.drag`), with its
 * mass; none when it declares none.
 * Parameter prop: The prop.
 * Returns: The drag.
 */
export function drag(
  prop: IAutoMovieMotionHumanProp,
): IAutoMovieProjectile.IDrag | undefined {
  const body: IAutoMovieBody | undefined = prop.body;
  if (!body?.drag) return undefined;
  return {
    coefficient: body.drag.coefficient,
    area: body.drag.area,
    mass: body.mass,
  };
}
