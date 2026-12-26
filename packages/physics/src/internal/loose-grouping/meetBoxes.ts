import type { AutoMoviePhysicsLooseGrouping } from "../../services/AutoMoviePhysicsLooseGrouping";
import { boxAt } from "./boxAt";

/**
 * Tell where something is that has to be in all of some boxes at once.
 *
 * In each stretch it is where all known boxes meet. Where they do not all meet, no place fits, and it can
 * be anywhere in the hull of all. All are read together and never in pairs, since a hull that stands for
 * two of them would then meet a third one that they do not. So their order changes nothing.
 *
 * @param all At least one.
 */
export function meetBoxes(
  all: readonly AutoMoviePhysicsLooseGrouping.IBoxes[],
): AutoMoviePhysicsLooseGrouping.IBoxes {
  if (all.length === 1) return all[0]!;
  const times: Float64Array = Float64Array.from(
    new Set(all.flatMap((one) => [...one.times])),
  ).sort();
  if (times.length < 2) return all[0]!;
  const boxes: Float64Array = new Float64Array(6 * (times.length - 1));
  for (let stretch: number = 0; stretch + 1 < times.length; ++stretch) {
    const middle: number = (times[stretch]! + times[stretch + 1]!) / 2;
    const known: readonly Float64Array[] = all.flatMap((one) => {
      const box: Float64Array | null = boxAt(one, middle);
      return box ? [box] : [];
    });
    const read = (corner: number, inner: boolean): number => {
      const values: readonly number[] = known.map((box) => box[corner]!);
      return (corner < 3) === inner ? Math.max(...values) : Math.min(...values);
    };
    const meets: boolean = [0, 1, 2].every(
      (axis) => read(axis, true) <= read(axis + 3, true),
    );
    for (let corner: number = 0; corner < 6; ++corner)
      boxes[6 * stretch + corner] = known.length === 0
        ? (corner < 3 ? -Infinity : Infinity)
        : read(corner, meets);
  }
  return { times, boxes };
}
