import type { AutoMovieHumanoidBone } from "@automovie/interface";

import type { IAimed } from "./IAimed";
import type { ISupportContactForm } from "./ISupportContactForm";
import type { Region } from "./Region";

/**
 * The form of a part that bears by its bone on the floor and by its region
 * above it.
 */
export function prepareBone(
  bone: AutoMovieHumanoidBone,
  region: Region,
  bearing: RegExp,
  normals: boolean,
): (aimed: IAimed) => ISupportContactForm {
  return ({ point, floor, axes }) =>
    floor
      ? { target: { bone, goal: point, axes }, bearing }
      : {
          target: {
            bone: region.bone,
            point: region.point,
            goal: point,
            axes,
            ...(normals
              ? {
                  normal: { local: region.normal, world: { x: 0, y: -1, z: 0 } },
                }
              : {}),
          },
        };
}
