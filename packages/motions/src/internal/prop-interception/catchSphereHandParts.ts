import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
} from "@automovie/interface";

import { catchSphereHandPart } from "./catchSphereHandPart";

/** Select the catching hand's colliders in their original order. */
export function catchSphereHandParts(
  colliderBones: readonly AutoMovieHumanoidBone[],
  side: AutoMovieHumanSide,
): readonly AutoMovieHumanoidBone[] {
  return colliderBones.filter((name: AutoMovieHumanoidBone): boolean =>
    catchSphereHandPart(name, side),
  );
}
