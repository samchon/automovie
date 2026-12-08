import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionTargetPerson,
} from "@automovie/interface";

import { readHumanPersonSite } from "./readHumanPersonSite";

/**
 * The frame target of a person target: the person's region as their site, or,
 * for a point laid beside the region (`tangent`), a surface patch centred on
 * the person target's own aim at offset 0.
 *
 * The aim lays the point on the body's curved surface
 * (`readHumanRegionTangent`), so a frame read through `AutoMovieMotionHumanFrame.of`,
 * a limb bound to the target and the aim itself read one point. A site has no
 * tangent offset, which is why a laid point is a patch on the aim rather than
 * a site.
 *
 * @param target The person target.
 * @returns Its frame target.
 */
export function readHumanPersonFrameTarget(
  target: IAutoMovieMotionTargetPerson,
): IAutoMovieMotionFrameTarget {
  return target.tangent === undefined
    ? readHumanPersonSite(target)
    : {
        type: "surfacePatch",
        of: target,
        placement: { type: "offset", up: 0, out: 0 },
      };
}
