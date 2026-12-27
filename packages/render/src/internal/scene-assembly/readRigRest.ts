import { AutoMovieGeometryRigPoseOperations } from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform,
  IAutoMovieSkinRig,
} from "@automovie/interface";

import type { IRigRest } from "./IRigRest";
import { listLinkLocals } from "./listLinkLocals";

/** Read the links of a drawn rig at rest. */
export function readRigRest(skinRig: IAutoMovieSkinRig): IRigRest {
  const { rig, rest }: AutoMovieGeometryRigPoseOperations.IRigPoser =
    AutoMovieGeometryRigPoseOperations.prepareRigPoser(skinRig);
  const locals: readonly IAutoMovieRigidTransform[] = listLinkLocals(
    rig,
    rest.frames,
  );
  return {
    links: rig.links.map(
      ({ id, parent }, link): IRigRest.ILink => ({
        id,
        parent: parent < 0 ? null : rig.links[parent]!.id,
        local: locals[link]!,
      }),
    ),
    bones: AutoMovieGeometryRigPoseOperations.linkBones(rig, rest.frames),
  };
}
