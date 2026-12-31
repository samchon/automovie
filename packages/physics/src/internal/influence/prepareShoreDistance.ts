import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieVector2, IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";

/**
 * Prepare how far a place is from the shore of a finite water, in the horizontal axes of what carries it.
 *
 * @returns The reader, metres from the frame that carries the water and a place in the world, or `null` where the water has no
 *   shore.
 */
export function prepareShoreDistance(
  volume: AutoMoviePhysicsInfluencePreparing.ILaw.IFluid["volume"],
): ((frame: Float64Array, place: readonly number[]) => number) | null {
  const sides: readonly ((point: IAutoMovieVector3) => number)[] = [
    ...(volume?.outline ? [volume.outline] : []),
    ...(volume?.holes ?? []),
  ].flatMap((ring) =>
    ring.map((corner, k) => AutoMovieGeometryMath.preparePointSegmentDistance(lay(corner), lay(ring[(k + 1) % ring.length]!))),
  );
  // An outline without corners holds nothing, wherever it goes.
  if (volume?.outline === undefined && !volume?.holes?.length) return null;
  return (frame, [x, y, z]) => {
    const [dx, dy, dz]: readonly number[] = [x! - frame[0]!, y! - frame[1]!, z! - frame[2]!];
    const at: IAutoMovieVector3 = {
      x: dx! * frame[3]! + dy! * frame[6]! + dz! * frame[9]!,
      y: dx! * frame[5]! + dy! * frame[8]! + dz! * frame[11]!,
      z: 0,
    };
    return sides.reduce((least, side) => Math.min(least, side(at)), Infinity);
  };
}

/** Lay a corner of a shore into the plane in which its distances are read. */
function lay({ x, y }: IAutoMovieVector2): IAutoMovieVector3 {
  return { x, y, z: 0 };
}
