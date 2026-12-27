import {
  AutoMovieGeometryRigPoseOperations,
  AutoMovieGeometryRigidTransform,
} from "@automovie/geometry";
import type { IAutoMovieRigidTransform } from "@automovie/interface";

/**
 * List where each placed link stands in the frame of the link that it hangs on, as a scene
 * graph takes it. The root stands in the frame of the model.
 *
 * @param frames Seven numbers for each link in the frame of the model: place, then unit quaternion.
 */
export function listLinkLocals(
  { links }: Pick<AutoMovieGeometryRigPoseOperations.INumberedRig, "links">,
  frames: ArrayLike<number>,
): readonly IAutoMovieRigidTransform[] {
  const placed: readonly IAutoMovieRigidTransform[] = links.map(
    (_, link): IAutoMovieRigidTransform => ({
      position: AutoMovieGeometryRigPoseOperations.linkPlace(frames, link),
      rotation: AutoMovieGeometryRigPoseOperations.linkTurn(frames, link),
    }),
  );
  return links.map(({ parent }, link): IAutoMovieRigidTransform =>
    parent < 0
      ? placed[link]!
      : AutoMovieGeometryRigidTransform.prepareRelative(placed[parent]!)(
          placed[link]!,
        ),
  );
}
