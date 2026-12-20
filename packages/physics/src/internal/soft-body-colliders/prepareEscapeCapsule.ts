import { AutoMovieGeometrySegmentGeometryOperations } from "@automovie/geometry";
import type {
  IAutoMovieSoftBodyResolvedCapsule,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { SoftBodyCapsuleReaction } from "./SoftBodyCapsuleReaction";
import type {
  SoftBodyCapsuleSpatialReaction,
} from "./SoftBodyCapsuleSpatialReaction";
import type { SoftBodyEscape } from "./SoftBodyEscape";

const segmentShare = AutoMovieGeometrySegmentGeometryOperations.segmentShare;

/**
 * Prepare the escape from a capsule's nearest segment point; zero axial distance
 * uses the original deterministic fallback axis.
 */
export function prepareEscapeCapsule(
  capsule: IAutoMovieSoftBodyResolvedCapsule,
  react?: SoftBodyCapsuleReaction,
  reactSpatial?: SoftBodyCapsuleSpatialReaction,
): SoftBodyEscape {
  const sx: number = capsule.to.x - capsule.from.x;
  const sy: number = capsule.to.y - capsule.from.y;
  const sz: number = capsule.to.z - capsule.from.z;
  const span: number = sx * sx + sy * sy + sz * sz;
  const center: IAutoMovieVector3 | null =
    reactSpatial === undefined
      ? null
      : {
          x: capsule.from.x + sx / 2,
          y: capsule.from.y + sy / 2,
          z: capsule.from.z + sz / 2,
        };
  return (predicted: Float64Array<ArrayBufferLike>, base: number): void => {
    const x: number = predicted[base];
    const y: number = predicted[base + 1];
    const z: number = predicted[base + 2];
    const along: number = segmentShare(
      (x - capsule.from.x) * sx +
        (y - capsule.from.y) * sy +
        (z - capsule.from.z) * sz,
      span,
    );
    const closestX: number = capsule.from.x + sx * along;
    const closestY: number = capsule.from.y + sy * along;
    const closestZ: number = capsule.from.z + sz * along;
    let dx: number = x - closestX;
    let dy: number = y - closestY;
    let dz: number = z - closestZ;
    let reached: number = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (reached >= capsule.radius) return;
    if (reached === 0) {
      if (span === 0) {
        dx = 0;
        dy = 1;
        dz = 0;
      } else {
        // Cross the segment with the least-aligned cardinal axis, so the escape
        // direction is radial even for a vertical capsule.
        const length: number = Math.sqrt(span);
        const nx: number = sx / length;
        const ny: number = sy / length;
        const nz: number = sz / length;
        if (Math.abs(nx) <= Math.abs(ny) && Math.abs(nx) <= Math.abs(nz)) {
          dx = 0;
          dy = nz;
          dz = -ny;
        } else if (Math.abs(ny) <= Math.abs(nz)) {
          dx = -nz;
          dy = 0;
          dz = nx;
        } else {
          dx = ny;
          dy = -nx;
          dz = 0;
        }
        reached = Math.sqrt(dx * dx + dy * dy + dz * dz);
      }
      reached = reached === 0 ? 1 : reached;
    }
    const factor: number = capsule.radius / reached;
    const nextX: number = closestX + dx * factor;
    const nextY: number = closestY + dy * factor;
    const nextZ: number = closestZ + dz * factor;
    predicted[base] = nextX;
    predicted[base + 1] = nextY;
    predicted[base + 2] = nextZ;
    if (react !== undefined && (nextX !== x || nextY !== y || nextZ !== z))
      react(capsule.id, base / 3, nextX - x, nextY - y, nextZ - z);
    else if (
      reactSpatial !== undefined && (nextX !== x || nextY !== y || nextZ !== z)
    )
      reactSpatial(
        capsule.id,
        base / 3,
        nextX - x,
        nextY - y,
        nextZ - z,
        nextX - center!.x,
        nextY - center!.y,
        nextZ - center!.z,
      );
  };
}
