import { AutoMovieEngineSoftBody } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanProp,
  IAutoMovieSoftBodyBoundarySample,
} from "@automovie/interface";

/** Copy the soft domain's rest configuration and apply the initial boundary anchors. */
export function createHumanSoftBoundaryRest(
  domain: IAutoMovieMotionHumanProp.ISoftDomain,
  first: IAutoMovieSoftBodyBoundarySample,
): number[] {
  const out: number[] =
    AutoMovieEngineSoftBody.softBodyRestConfiguration(domain);
  for (const a of first.anchors) {
    out[a.particle * 3] = a.position.x;
    out[a.particle * 3 + 1] = a.position.y;
    out[a.particle * 3 + 2] = a.position.z;
  }
  return out;
}
