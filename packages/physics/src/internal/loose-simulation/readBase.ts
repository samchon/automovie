import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import type { ILooseCase } from "./ILooseCase";
import { blendPoints } from "./blendPoints";
import { namesPart } from "./namesPart";

/** Seconds that are one. */
const SAME: number = 1 / 1_073_741_824;

/**
 * Read the rest shape of every point at a second.
 *
 * A part that gets another rest shape goes there evenly from the one that it had when the
 * change began.
 *
 * @param bases The rest shapes before the changes that act now, three numbers for each point.
 * @param known Where each change brings each matter, kept over several seconds of the same matters.
 * @returns The same list when nothing changes at that second.
 */
export function readBase(
  { matters, props: { changes } }: Pick<ILooseCase, "matters" | "props">,
  bases: Float64Array,
  second: number,
  known: Map<AutoMoviePhysicsLooseSimulation.IShaped, Float64Array[]> = new Map(),
): Float64Array {
  let out: Float64Array = bases;
  for (const change of changes) {
    if (change.type !== "shape") continue;
    const { during: { start, end }, part, rest }: AutoMoviePhysicsLooseSimulation.IShaped = change;
    // What ended before is a part of the list already.
    if (second <= start || second > end + SAME) continue;
    const share: number = Math.min(1, (second - start) / (end - start));
    let brings: Float64Array[] | undefined = known.get(change);
    if (!brings) known.set(change, brings = []);
    for (const [number, matter] of matters.entries()) {
      if (!namesPart([part], matter.part)) continue;
      if (out === bases) out = bases.slice();
      brings[number] ??= blendPoints(matter.mesh, rest);
      const wanted: Float64Array = brings[number];
      for (let k: number = 0; k < wanted.length; ++k)
        out[3 * matter.first +
        k] = bases[3 * matter.first +
        k] + share * (wanted[k] -
        bases[3 * matter.first +
        k]);
    }
  }
  return out;
}
