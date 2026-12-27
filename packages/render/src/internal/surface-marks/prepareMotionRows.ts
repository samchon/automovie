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
): () => IMotionRow | null {
  let row: IMotionRow | null | undefined;
  return (): IMotionRow | null => {
    if (row !== undefined) return row;
    const { value: reader }: ReturnType<typeof AutoMovieKinematicsMotionPlaying.prepare> =
      AutoMovieKinematicsMotionPlaying.prepare({ motion });
    const known: Map<number, IAutoMovieStagedSample> = new Map();
    row = reader && ((second: number): IAutoMovieStagedSample => {
      const sample: IAutoMovieStagedSample = known.get(second) ??
        reader.read({ second });
      known.set(second, sample);
      return sample;
    });
    return row;
  };
}
