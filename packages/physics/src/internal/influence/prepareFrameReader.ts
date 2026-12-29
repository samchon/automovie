import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { FRAME } from "./FRAME";
import type { IFrameReader } from "./IFrameReader";
import { carryFrame } from "./carryFrame";
import { prepareMade } from "./prepareMade";
import { readMoveFrame } from "./readMoveFrame";
import { writeStillFrame } from "./writeStillFrame";

/**
 * Prepare the reading of a frame, on a link, by itself or made of others.
 *
 * @returns The reader, or the number of the body when it is not one of `bodies`.
 */
export function prepareFrameReader(
  frame: AutoMoviePhysicsInfluencePreparing.IFrame,
  bodies: readonly AutoMoviePhysicsInfluencePreparing.IBody[],
  sample?: {
    epoch: number;
    readonly told: Map<AutoMoviePhysicsInfluencePreparing.IFrameTold, {
      read: IFrameReader; shared: boolean;
    }>;
  },
): IFrameReader | number {
  if (frame.type === "moves")
    return (second, _, out): null => {
    readMoveFrame(frame.move, second, out, 0);
    return null;
  };
  if (frame.type === "told") {
    const found = sample?.told.get(frame);
    if (found) {
      found.shared = true;
      return found.read;
    }
    let lastEpoch = -1;
    let lastSecond = 0;
    let saved: Float64Array | undefined;
    const entry = {
      shared: false,
      read: (second: number, _: readonly Float64Array[], out: Float64Array): null => {
        if (saved && sample && lastEpoch === sample.epoch && Object.is(lastSecond, second)) {
          out.set(saved);
          return null;
        }
        frame.read(second, out);
        assertValidToldFrame(out);
        if (sample && entry.shared) {
          (saved ??= new Float64Array(FRAME)).set(out.subarray(0, FRAME));
          lastSecond = second;
          lastEpoch = sample.epoch;
        }
        return null;
      },
    };
    sample?.told.set(frame, entry);
    return entry.read;
  }
  if (frame.type === "made") {
    const made: ReturnType<typeof prepareMade> = prepareMade(frame, (member) =>
      prepareFrameReader(member, bodies, sample),
    );
    return typeof made === "number" ? made : made.read;
  }
  // Whoever moves a loose part tells where its points are.
  if (frame.type === "points") return frame.body;
  const index: number = bodies.findIndex(({ body }) => body === frame.body);
  if (index < 0) return frame.body;
  const own: Float64Array = new Float64Array(FRAME);
  writeStillFrame(frame.at, own, 0);
  return (_, links, out): null => {
    carryFrame(links[index], FRAME * frame.link, own, 0, out, 0);
    return null;
  };
}

/**
 * Verify that an `IFrameTold.read` callback wrote a right-handed orthonormal
 * 3×3 rotation matrix in slots `3..11`.
 */
function assertValidToldFrame(out: Float64Array): void {
  if (out.length < FRAME)
    throw new RangeError(`Told frame must have at least ${FRAME} entries, got ${out.length}.`);
  // A callback can overflow when converting a displacement or a speed to world units.
  for (let i: number = 0; i < FRAME; ++i) {
    if (i >= 3 && i < 12) continue;
    if (AutoMovieGeometryMath.overflowsBinary64(out[i]!))
      throw new RangeError(`Told frame position or velocity overflow at slot ${i}.`);
  }
  const r00: number = out[3]!;
  const r01: number = out[4]!;
  const r02: number = out[5]!;
  const r10: number = out[6]!;
  const r11: number = out[7]!;
  const r12: number = out[8]!;
  const r20: number = out[9]!;
  const r21: number = out[10]!;
  const r22: number = out[11]!;
  const tol: number = 1e-4;
  const orthonormal: boolean =
    Math.abs(r00 * r00 + r01 * r01 + r02 * r02 - 1) <= tol &&
    Math.abs(r10 * r10 + r11 * r11 + r12 * r12 - 1) <= tol &&
    Math.abs(r20 * r20 + r21 * r21 + r22 * r22 - 1) <= tol &&
    Math.abs(r00 * r10 + r01 * r11 + r02 * r12) <= tol &&
    Math.abs(r00 * r20 + r01 * r21 + r02 * r22) <= tol &&
    Math.abs(r10 * r20 + r11 * r21 + r12 * r22) <= tol;
  if (!orthonormal)
    throw new RangeError("Told frame rotation matrix is not orthonormal.");
  // Three orthonormal rows leave a determinant next to 1 or to -1.
  const det: number =
    r00 * (r11 * r22 - r12 * r21) -
    r01 * (r10 * r22 - r12 * r20) +
    r02 * (r10 * r21 - r11 * r20);
  if (det < 0)
    throw new RangeError(`Told frame rotation determinant must be positive, got ${det}.`);
}
