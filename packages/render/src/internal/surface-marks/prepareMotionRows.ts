import type {
  IAutoMovieStagedMotion,
  IAutoMovieStagedSample,
} from "@automovie/interface";
import { AutoMovieKinematicsMotionPlaying } from "@automovie/kinematics";

import type { IMotionRow } from "./IMotionRow";

/**
 * Read a motion for what its bodies leave behind, each second once.
 *
 * The dents and the matter of one body are both prepared from the ways of all bodies, and
 * mostly at the same seconds. The motion is opened at the first question.
 *
 * @returns The reader, or `null` for a motion that cannot be played.
 */
export function prepareMotionRows(
  motion: IAutoMovieStagedMotion,
): (source?: IAutoMovieStagedMotion, cut?: number) => IMotionRow | null {
  const readers = new Map<IAutoMovieStagedMotion, IMotionRow | null>();
  return (requested, cut): IMotionRow | null => {
    const source: IAutoMovieStagedMotion = requested ?? motion;
    const found = readers.get(source);
    if (found !== undefined) return found;
    const { value: reader }: ReturnType<typeof AutoMovieKinematicsMotionPlaying.prepare> =
      AutoMovieKinematicsMotionPlaying.prepare({ motion: source });
    const known: Map<number, IAutoMovieStagedSample> = new Map();
    const row: IMotionRow | null = reader && ((second: number): IAutoMovieStagedSample => {
      const sample: IAutoMovieStagedSample = known.get(second) ??
        reader.read({ second, side: second === cut ? "left" : "right" });
      known.set(second, sample);
      return sample;
    });
    readers.set(source, row);
    return row;
  };
}
