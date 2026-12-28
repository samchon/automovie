import type { AutoMoviePhysicsSurfaceCrossing } from "@automovie/physics";

import type { ICollisionPartSurface } from "./ICollisionPartSurface";
import type { ICrossingRead } from "./ICrossingRead";
import { placeRigidSurface } from "./placeRigidSurface";
import { readCrossingSurface } from "./readCrossingSurface";

/**
 * The whole surface of a part for a proof of physics. One that deforms is posed first, so the
 * scene has to stand at its instant unless it was posed before.
 *
 * @returns `null` for a part that owns only a piece of its surface and for one that cannot be
 *   read.
 */
export function readWholeSurface(
  part: ICollisionPartSurface | undefined,
): AutoMoviePhysicsSurfaceCrossing.ISurface | null {
  const rigid: AutoMoviePhysicsSurfaceCrossing.ISurface | null = placeRigidSurface(part);
  if (rigid !== null || part === undefined || part.owns !== undefined) return rigid;
  const read: ICrossingRead = readCrossingSurface(part);
  return read.success ? read.surface : null;
}
