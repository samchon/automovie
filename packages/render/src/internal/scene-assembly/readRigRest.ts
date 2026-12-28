import { AutoMovieGeometryRigPoseOperations } from "@automovie/geometry";
import type { IAutoMovieRigidTransform } from "@automovie/interface";

import type { IRigRest } from "./IRigRest";
import { listLinkLocals } from "./listLinkLocals";

/** Read the links of a drawn rig at rest. */
export function readRigRest(
  { rig, rest }: AutoMovieGeometryRigPoseOperations.IRigPoser,
): IRigRest {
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
