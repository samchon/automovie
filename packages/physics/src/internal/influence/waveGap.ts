import { SPARE } from "../free-flight/SPARE";
import { FRAME_BLUR } from "./FRAME_BLUR";
import type { IMovedWater } from "./IMovedWater";
import type { IWaveGap } from "./IWaveGap";
import type { IWayGap } from "./IWayGap";
import { sizeTimes } from "./sizeTimes";

/**
 * Bound how the surface of a fluid near a place can differ between two near states over a time.
 *
 * In the axes of the frame that carries them waves depend on the place and the second alone. So at one second they differ by how
 * far both places lie apart there, and over the time by how far the place goes there and by the time itself. Their flow turns
 * with that frame besides. Both rises per metre stand upon an upward part of 1, so the unit normals differ by no more than them.
 *
 * Where both places are the same one the reading is the same, and nothing that it misses counts.
 *
 * @param place Metres in the world at the begin, in the state that is read.
 * @param way How far that place differs, and how far it goes, in the frame that carries the fluid.
 * @param length Seconds of the time.
 */
export function waveGap(
  { frame, moved, goes, waves }: IMovedWater,
  place: readonly [number, number, number],
  { far, shift, slides }: IWayGap,
  length: number,
): IWaveGap {
  if (waves === null) return { plane: frame, change: SAME, strays: SAME, fastest: 0 };
  const { fastest, read, plane } = waves;
  const domain = { reach: (far + shift) * (1 + 4 * FRAME_BLUR), time: waves.time };
  /** Read how the waves change over a way and a time in their frame, which turns by a share of its axes. */
  const differ = (way: number, seconds: number, turn: number): IWaveGap.IShift => {
    if (way === Infinity) return { height: Infinity, lean: 2, flow: 2 * fastest };
    const { height, lean, flow }: ReturnType<typeof read> = read(way, seconds, domain);
    return {
      height,
      lean: Math.min(2, lean),
      flow: Math.min(2 * fastest, (flow + sizeTimes(turn, fastest)) * (1 + SPARE)),
    };
  };
  return {
    plane: plane(place),
    change: shift === 0 && moved.turn === 0 ? SAME : differ(shift, 0, moved.turn),
    strays: length === 0 ? SAME : differ(slides, length, Math.min(2, sizeTimes(goes.turning, length) * (1 + SPARE))),
    fastest,
  };
}

/** What a surface differs by from itself. */
const SAME: IWaveGap.IShift = { height: 0, lean: 0, flow: 0 };
