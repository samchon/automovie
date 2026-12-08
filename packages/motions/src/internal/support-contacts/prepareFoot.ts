import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanSupport,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IAimed } from "./IAimed";
import type { ISide } from "./ISide";
import type { ISupportContactForm } from "./ISupportContactForm";

/**
 * A foot's form, its sole laid on a named target's normal.
 */
export function prepareFoot(
  { toes, toe, foot }: ISide,
  { target }: IAutoMovieMotionHumanSupport.IContact,
  normals: boolean,
): (aimed: IAimed) => ISupportContactForm {
  const outward: IAutoMovieVector3 | undefined =
    target !== "on" && target?.kind === "point" && target.frame === "world"
      ? target.normal
      : undefined;
  const world: IAutoMovieVector3 =
    outward === undefined
      ? { x: 0, y: -1, z: 0 }
      : AutoMovieEngineVector3.scale(
          AutoMovieEngineVector3.normalize(outward),
          -1,
        );
  return ({ point, floor, axes }) => ({
    target: {
      bone: toes,
      goal: point,
      axes,
      ...(normals
        ? { normal: { local: { ...toe! }, world: { ...world } } }
        : {}),
    },
    ...(floor ? { bearing: foot } : {}),
  });
}
