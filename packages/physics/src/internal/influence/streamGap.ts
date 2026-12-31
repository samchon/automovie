import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { SPARE } from "../free-flight/SPARE";
import type { IGapCase } from "./IGapCase";
import type { IMovedFrame } from "./IMovedFrame";
import type { IStreamShare } from "./IStreamShare";
import type { IWayGap } from "./IWayGap";
import { boundSize } from "./boundSize";
import { boundTurned } from "./boundTurned";
import { readSize } from "./readSize";
import { sizeTimes } from "./sizeTimes";

/**
 * Bound how far a stream over a plain frame can differ at a place between two near states over a time, metres per second.
 *
 * It turns with the frame. Each gust is a cosine of the way along the stream and the second. The growth with the height is a power,
 * so over a way of one length it changes most where that begins at an end of the heights or at the surface.
 *
 * @param vary The factor of its mean stream, or `null` for 1.
 * @param water The frame of the fluid.
 * @param place Metres in the world at the begin, in the state that is read.
 * @param way How far that place differs, and how far it goes, in the frame of the fluid. The way along the stream and the height do
 *   by no more.
 */
export function streamGap(
  { flow, size, shear }: Pick<AutoMoviePhysicsInfluencePreparing.ILaw.IFluid, "flow" | "size" | "shear">,
  vary: IStreamShare | null,
  { second, to, length }: Pick<IGapCase, "second" | "to" | "length">,
  { frame, moved: water, goes }: IMovedFrame,
  place: readonly [number, number, number],
  { shift, slides }: Pick<IWayGap, "shift" | "slides">,
): IStreamGap {
  const { greatest: times }: ReturnType<typeof boundSize> = boundSize(size, second, to);
  const mean: number = boundTurned(flow);
  const fast: number = sizeTimes(mean, times) * (1 + SPARE);
  if (fast === 0) return { change: 0, strays: 0, greatest: 0 };
  /** Metres per second by which the size of the stream can leave that at the begin. */
  const grows: number = sizeTimes(mean, Math.max(0, times - Math.abs(readSize(size, second))));
  const turns: number = Math.min(2, sizeTimes(goes.turning, length) * (1 + SPARE));
  if (vary === null)
    return {
      change: sizeTimes(fast, water.turn) * (1 + SPARE),
      strays: length === 0 ? 0 : (sizeTimes(fast, turns) + grows) * (1 + SPARE),
      greatest: fast,
    };

  const [x, y, z]: readonly [number, number, number] = [place[0] - frame[0]!, place[1] - frame[1]!, place[2] - frame[2]!];
  let [swell, change, strays]: [number, number, number] = [1, 0, 0];
  for (let gust: number = 0; gust < vary.harmonics.length; gust += 4) {
    const amplitude: number = Math.abs(vary.harmonics[gust]!);
    const [along, over]: readonly [number, number] = [Math.abs(vary.harmonics[gust + 1]!), Math.abs(vary.harmonics[gust + 2]!)];
    swell = (swell + amplitude) * (1 + SPARE);
    change = (change + sizeTimes(amplitude, Math.min(2, sizeTimes(along, shift)))) * (1 + SPARE);
    strays = (strays + sizeTimes(amplitude, Math.min(2, sizeTimes(along, slides) + sizeTimes(over, length)))) * (1 + SPARE);
  }
  /** The greatest growth, how far it differs, and how far it goes over the time. */
  let [grown, differs, rises]: [number, number, number] = [1, 0, 0];
  if (shear !== undefined && shear.exponent > 0) {
    const height: number = x * frame[4]! + y * frame[7]! + z * frame[10]!;
    const grow = (over: number): number => AutoMovieGeometryMath.pow(Math.max(0, over) / shear.reference, shear.exponent);
    const passes = (from: number, way: number): number => Math.max(0, grow(from + way) * (1 + SPARE) - grow(from) * (1 - SPARE));
    const [low, high]: readonly [number, number] = [height - slides - shift, height + slides];
    grown = grow(high + shift) * (1 + SPARE);
    if (shift > 0) differs = Math.max(passes(low, shift), passes(high, shift), low < 0 && high > 0 ? passes(0, shift) : 0);
    if (slides > 0) rises = passes(height - slides, 2 * slides);
  }
  const differ = (gusts: number, growth: number, turn: number): number =>
    sizeTimes(fast, sizeTimes(grown, gusts) + sizeTimes(growth, swell) + sizeTimes(sizeTimes(grown, swell), turn)) * (1 + SPARE);
  return {
    change: differ(change, differs, water.turn),
    strays: length === 0 ? 0 : (differ(strays, rises, turns) + sizeTimes(grows, sizeTimes(grown, swell))) * (1 + SPARE),
    greatest: sizeTimes(fast, sizeTimes(grown, swell)) * (1 + SPARE),
  };
}

/** A stream at a place over a time, metres per second. */
interface IStreamGap {
  /** How far it differs between both states at the same second. */
  readonly change: number;

  /** How far that of the state that is read leaves what it is at the begin. */
  readonly strays: number;

  /** Its greatest speed over the frame in either state. */
  readonly greatest: number;
}
