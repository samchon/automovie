import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { readFrameTurn } from "../loose-simulation/readFrameTurn";
import { shareTurns } from "../loose-simulation/shareTurns";
import { FRAME } from "./FRAME";
import type { IFrameReader } from "./IFrameReader";
import { carryFrame } from "./carryFrame";
import { prepareFrameReader } from "./prepareFrameReader";
import { writeStillFrame } from "./writeStillFrame";

/**
 * Prepare the reading of a frame that is made of others.
 *
 * Its place is their mean and its attitude the one nearest to theirs. It turns as that attitude follows them,
 * and a place beside the mean goes with it.
 *
 * @returns The mean, or the number of a body that is not one of `bodies`.
 */
export function prepareMean(
  { members: stated, at, undecided }: AutoMoviePhysicsInfluencePreparing.IFrameMade,
  bodies: readonly AutoMoviePhysicsInfluencePreparing.IBody[],
): IMean | number {
  const counted: readonly AutoMoviePhysicsInfluencePreparing.IFrameMade.IMember[] = stated.filter(
    ({ weight }) => weight > 0,
  );
  const whole: number = counted.reduce((sum, { weight }) => sum + weight, 0);
  const weights: readonly number[] = counted.map(
    ({ weight }) => weight / whole,
  );
  const readers: IFrameReader[] = [];
  for (const { frame } of counted) {
    const reader: IFrameReader | number = prepareFrameReader(frame, bodies);
    if (typeof reader === "number") return reader;
    readers.push(reader);
  }
  const own: Float64Array = new Float64Array(FRAME);
  writeStillFrame(at, own, 0);
  const mean: Float64Array = new Float64Array(FRAME);
  return {
    members: counted.map(({ frame }, member) => ({ frame, weight: weights[member] })),
    read: (second, links, out) => {
      const frames: readonly Float64Array[] = readers.map((read) => {
        const frame: Float64Array = new Float64Array(FRAME);
        read(second, links, frame);
        return frame;
      });
      const { rotation: [a, b, c, d], shares, single } = shareTurns(frames.map(readFrameTurn), weights);
      if (!single) undecided?.(second);
      const [x, y, z]: readonly number[] = [0, 1, 2].map((axis) => frames.reduce((
        sum,
        frame,
        member,
      ) => sum + weights[member] * frame[axis], 0));
      writeStillFrame({ position: { x, y, z }, rotation: { x: a, y: b, z: c, w: d } }, mean, 0);
      for (let axis: number = 0; axis < 3; ++axis)
        for (const [member, frame] of frames.entries()) {
          const share: readonly number[] = shares[member];
          mean[12 + axis] += weights[member] * frame[12 + axis];
          mean[15 + axis] += share[3 * axis] * frame[15] + share[3 * axis + 1] * frame[16] + share[3 * axis + 2] * frame[17];
        }
      carryFrame(mean, 0, own, 0, out, 0);
      return { frames, shares, beside: [out[0] - x, out[1] - y, out[2] - z] };
    },
  };
}

/** The mean of some frames. */
interface IMean {
  /** The frames that count. Their weights sum to 1. */
  readonly members: readonly AutoMoviePhysicsInfluencePreparing.IFrameMade.IMember[];

  /** Write the made frame in motion, and tell what each member does for it. */
  readonly read: (second: number, links: readonly Float64Array[], out: Float64Array) => {
    /** The members in motion. */
    readonly frames: readonly Float64Array[];

    /** From the mean of the places to the frame, metres in the world. */
    readonly beside: readonly [number, number, number];

    /** How the attitude follows that of each member, nine numbers row by row. They sum to the unit matrix. */
    readonly shares: readonly (readonly number[])[];
  };
}
