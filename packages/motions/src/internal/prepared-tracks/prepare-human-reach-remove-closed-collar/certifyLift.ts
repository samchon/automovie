import {
  AutoMovieCoreFilmTolerance,
  AutoMovieCorePhysics,
  type AutoMovieCorePhysicsGjkTypes,
} from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeBounds,
  IAutoMovieResult,
} from "@automovie/interface";

import { wardrobeFinding } from "../../apparel/hands/wardrobeFinding";
import type {
  IHumanClosedCollarRemovalCourse as IRemovalCourse,
} from "../../apparel/overhead/IHumanClosedCollarRemovalCourse";
import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import { ORIGIN } from "../../reference-frames/ORIGIN";

/** Bound the rigid sweep and its wrist fit's allowed positional drift. */
export function certifyLift(
  garment: string,
  { shapes, colliders, seated, raised }: IRemovalCourse,
): IAutoMovieResult<number, IAutoMovieMotionError, null> {
  const floor: number = -AutoMovieCoreFilmTolerance.RIGID;
  const gap: ReturnType<typeof AutoMovieCorePhysics.preparePhysicalShapeGjk> =
    AutoMovieCorePhysics.preparePhysicalShapeGjk(floor);
  const obstacles: readonly AutoMovieCorePhysicsGjkTypes.ISolid[] = colliders.flatMap(
    ({ pose, shapes }) =>
      shapes.map(
        (shape: IAutoMoviePhysicalShape): AutoMovieCorePhysicsGjkTypes.ISolid =>
          AutoMovieCorePhysics.preparePhysicalShapeGjkSolid(shape)(pose),
      ),
  );
  let radius: number = 0;
  for (const shape of shapes) {
    const read: ReturnType<typeof AutoMovieCorePhysics.preparePhysicalShapeGjkSolid> =
      AutoMovieCorePhysics.preparePhysicalShapeGjkSolid(shape);
    const swept: AutoMovieCorePhysicsGjkTypes.ISolid = AutoMovieCorePhysics.physicalShapeGjkCast(
      read(seated),
      read(raised),
      AutoMovieCoreFilmTolerance.REFINEMENT,
    );
    if (
      obstacles.some((other: AutoMovieCorePhysicsGjkTypes.ISolid): boolean => gap(swept, other).lower < floor)
    )
      return refuseHumanMotion(wardrobeFinding("reach", garment, "the collar rim cannot clear the displayed head or upper body during removal"));
    const { min, max }: IAutoMoviePhysicalShapeBounds.IResult =
      AutoMovieCorePhysics.preparePhysicalShapeBounds(shape)(ORIGIN);
    radius = Math.max(radius, Math.hypot(
      Math.max(-min.x, max.x), Math.max(-min.y, max.y), Math.max(-min.z, max.z),
    ));
  }
  return { success: true, value: radius };
}
