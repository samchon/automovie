import type { AutoMoviePhysicsLooseGrouping } from "../../services/AutoMoviePhysicsLooseGrouping";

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
  const cursors: number[] = new Array(all.length).fill(0);
  const hull: Float64Array = new Float64Array(6);
  for (let stretch: number = 0; stretch + 1 < times.length; ++stretch) {
    const start: number = times[stretch]!;
    const at: number = 6 * stretch;
    boxes.fill(-Infinity, at, at + 3);
    boxes.fill(Infinity, at + 3, at + 6);
    hull.fill(Infinity, 0, 3).fill(-Infinity, 3);
    let absent: boolean = false;
    for (let i: number = 0; i < all.length; ++i) {
      const row: AutoMoviePhysicsLooseGrouping.IBoxes = all[i]!;
      let k: number = cursors[i]!;
      while (k + 1 < row.times.length && row.times[k + 1]! <= start) ++k;
      cursors[i] = k;
      if (k + 1 >= row.times.length || start < row.times[k]! || 6 * (k + 1) > row.boxes.length)
        continue;
      const base: number = 6 * k;
      // No solid is distinct from inconsistent bounds on a present solid.
      if (row.boxes[base]! > row.boxes[base + 3]!) {
        absent = true;
        break;
      }
      for (let axis: number = 0; axis < 3; ++axis) {
        const low: number = row.boxes[base + axis]!;
        const high: number = row.boxes[base + 3 + axis]!;
        boxes[at + axis] = Math.max(boxes[at + axis]!, low);
        boxes[at + 3 + axis] = Math.min(boxes[at + 3 + axis]!, high);
        hull[axis] = Math.min(hull[axis]!, low);
        hull[axis + 3] = Math.max(hull[axis + 3]!, high);
      }
    }
    if (absent) {
      boxes.fill(Infinity, at, at + 3);
      boxes.fill(-Infinity, at + 3, at + 6);
    } else if (
      boxes[at]! > boxes[at + 3]! ||
      boxes[at + 1]! > boxes[at + 4]! ||
      boxes[at + 2]! > boxes[at + 5]!
    ) boxes.set(hull, at);
  }
  return { times, boxes };
}
