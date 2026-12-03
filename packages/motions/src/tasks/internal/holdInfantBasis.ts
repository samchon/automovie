import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  prepareAlignHumanHandSurface,
} from "../../posture/internal/prepareAlignHumanHandSurface";

/*
 * The rotation that takes a held infant's `+Y` to its body's line and its `+Z`
 * toward its face: the face's way made square to the line first, so a face not
 * across the line still turns the infant about it.
 * Parameter line: The unit line from the infant's seat to its head.
 * Parameter face: The way its face faces.
 * Returns: The rotation.
 */
export function holdInfantBasis(
  line: IAutoMovieVector3,
  face: IAutoMovieVector3,
): IAutoMovieQuaternion {
  return prepareAlignHumanHandSurface({
    normal: { x: 0, y: 1, z: 0 },
    forward: { x: 0, y: 0, z: 1 },
  })({
    normal: line,
    forward: AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.subtract(
        face,
        AutoMovieEngineVector3.scale(
          line,
          AutoMovieEngineVector3.dot(face, line),
        ),
      ),
    ),
  });
}
