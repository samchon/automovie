import { AutoMovieEnginePhysics } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMoviePhysicalShapeBounds,
  IAutoMovieVector3,
} from "@automovie/interface";

/** World-axis bounds used by arm trajectory collision preparation. */
export type HumanArmTrajectoryBox = IAutoMoviePhysicalShapeBounds.IResult;

/** A placed collider's bounds from the physical shape owner. */
export function humanArmTrajectoryShapeBox(
  shape: IAutoMovieMotionHumanArmGeometry.IShape,
): HumanArmTrajectoryBox {
  return AutoMovieEnginePhysics.preparePhysicalShapeBounds(shape.shape)(
    shape.pose,
  );
}

/** Start a box for the control points or probes of a collision window. */
export function emptyHumanArmTrajectoryBox(): HumanArmTrajectoryBox {
  return {
    min: { x: Infinity, y: Infinity, z: Infinity },
    max: { x: -Infinity, y: -Infinity, z: -Infinity },
  };
}

/** Include the ball about one control point in the window's box. */
export function includeHumanArmTrajectoryBall(
  box: HumanArmTrajectoryBox,
  point: IAutoMovieVector3,
  radius: number,
): void {
  box.min.x = Math.min(box.min.x, point.x - radius);
  box.min.y = Math.min(box.min.y, point.y - radius);
  box.min.z = Math.min(box.min.z, point.z - radius);
  box.max.x = Math.max(box.max.x, point.x + radius);
  box.max.y = Math.max(box.max.y, point.y + radius);
  box.max.z = Math.max(box.max.z, point.z + radius);
}

/** Bound the placed probes belonging to one audit part. */
export function humanArmTrajectoryProbeBox(
  placed: IAutoMovieMotionHumanArmGeometry.IPlaced,
  probes: readonly number[],
): HumanArmTrajectoryBox {
  const box: HumanArmTrajectoryBox = emptyHumanArmTrajectoryBox();
  for (const index of probes) {
    const [point, radius] = placed.probes[index]!;
    includeHumanArmTrajectoryBall(box, point, radius);
  }
  return box;
}

/**
 * Lower bound on clearance in metres when an axis separates the boxes.
 *
 * The greatest axial gap is at most the Euclidean separation. Apply a
 * relative pad to keep near-boundary pairs in the narrow phase.
 */
export function humanArmTrajectoryBoxGap(
  a: HumanArmTrajectoryBox,
  b: HumanArmTrajectoryBox,
): number {
  return Math.max(
    separated(a.min.x, b.max.x),
    separated(b.min.x, a.max.x),
    separated(a.min.y, b.max.y),
    separated(b.min.y, a.max.y),
    separated(a.min.z, b.max.z),
    separated(b.min.z, a.max.z),
  );
}

/**
 * Prepare candidate lookup against boxes ordered by their first X endpoint.
 *
 * Stop the scan where that endpoint passes the query's expanded interval.
 * Test the full boxes for the pairs left on X, as in FCL's sweep and prune
 * (ae86ecd, `include/fcl/broadphase/broadphase_SaP-inl.h`).
 */
export function prepareHumanArmTrajectoryBoxCandidates(
  boxes: readonly HumanArmTrajectoryBox[],
): (moving: HumanArmTrajectoryBox, floor: number) => ReadonlySet<number> {
  const order: number[] = boxes
    .map((_: HumanArmTrajectoryBox, index: number): number => index)
    .sort((a: number, b: number): number =>
      boxes[a]!.min.x - boxes[b]!.min.x,
    );
  return (moving: HumanArmTrajectoryBox, floor: number): ReadonlySet<number> => {
    const candidates: Set<number> = new Set();
    for (const index of order) {
      const fixed: HumanArmTrajectoryBox = boxes[index]!;
      if (separated(fixed.min.x, moving.max.x) > floor) break;
      if (humanArmTrajectoryBoxGap(fixed, moving) <= floor)
        candidates.add(index);
    }
    return candidates;
  };
}

function separated(low: number, high: number): number {
  return low - high - 1e-9 * Math.max(1, Math.abs(low), Math.abs(high));
}
