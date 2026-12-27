import { boxInGapFrame } from "./boxInGapFrame";
import { invertGapFrame } from "./invertGapFrame";
import { joinGapFrames } from "./joinGapFrames";

/**
 * Metres that two boxes in frames of their own keep at least, along the faces of either, or 0
 * where no face parts them.
 *
 * One box is held by a box in the frame of the other. A gap there along an axis lies between two
 * parallel planes, and the row of the inverse frame for that axis tells how far apart these are
 * in the world.
 *
 * @reference [Jolt Physics](https://github.com/jrouwe/JoltPhysics): the box of a turned box
 * @reference [FCL](https://github.com/flexible-collision-library/fcl): the axes of two turned
 *   boxes
 */
export function boundBoxGap(
  extentA: Float64Array,
  frameA: Float64Array,
  extentB: Float64Array,
  frameB: Float64Array,
): number {
  let gap: number = 0;
  function measure(
    extent: Float64Array,
    frame: Float64Array,
    other: Float64Array,
    otherFrame: Float64Array,
  ): void {
    const inverse: Float64Array | null = invertGapFrame(frame);
    if (inverse === null) return;
    const held: Float64Array = new Float64Array(6);
    boxInGapFrame(joinGapFrames(inverse, otherFrame), other, 0, held);
    for (let axis: number = 0; axis < 3; ++axis) {
      const x: number = inverse[axis]!;
      const y: number = inverse[3 + axis]!;
      const z: number = inverse[6 + axis]!;
      const way: number = Math.max(
        extent[axis]! - held[axis + 3]!,
        held[axis]! - extent[axis + 3]!,
      );
      gap = Math.max(gap, way / Math.sqrt(x * x + y * y + z * z));
    }
  }
  measure(extentA, frameA, extentB, frameB);
  measure(extentB, frameB, extentA, frameA);
  return gap;
}
