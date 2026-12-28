import type { ILooseCase } from "./ILooseCase";
import type { ILooseCut } from "./ILooseCut";
import type { ILooseMatter } from "./ILooseMatter";
import type { ILooseSheet } from "./ILooseSheet";
import type { ILooseState } from "./ILooseState";
import type { ILooseTension } from "./ILooseTension";
import type { ILooseVolume } from "./ILooseVolume";
import { readBase } from "./readBase";
import { strainCord } from "./strainCord";
import { strainSheet } from "./strainSheet";
import { strainVolume } from "./strainVolume";
import { tearSheet } from "./tearSheet";
import { tearVolume } from "./tearVolume";
import { tearWeaker } from "./tearWeaker";

/**
 * Find where each part tears because it is drawn farther than it bears.
 *
 * A strain is read over a whole cell of the rig, also when it was divided, because the parts of a
 * cut cell may be as short as they like. A strain that stayed counts too. A line on which a part is weaker
 * opens wherever it is drawn too far. Beside such lines each part tears at its worst place alone, since that
 * takes the load off the places beside it, and the next step looks again.
 *
 * A part that states no strain which it bears is not looked at.
 *
 * @returns The tears of each matter.
 */
export function tearMatters(
  one: ILooseCase,
  { places, bases }: Pick<ILooseState, "places" | "bases">,
  second: number,
): readonly (readonly ILooseCut[])[] {
  if (one.matters.every(isWhole)) return one.matters.map(() => []);
  const base: Float64Array = readBase(one, bases, second);
  return one.matters.map((matter) => {
    if (isWhole(matter)) return [];
    const { declared: { breaks = Infinity }, first, count } = matter;
    const [now, still]: readonly Float64Array[] = [places, base].map((all) =>
      all.subarray(3 * first, 3 * (first + count)),
    );
    const strains: ReadonlyMap<number, ILooseTension> = isSheet(matter)
      ? strainSheet(matter, now)
      : isVolume(matter)
        ? strainVolume(matter, now)
        : strainCord(matter, now, still);
    const lines: readonly ILooseCut[] = tearWeaker(matter, strains, second);
    if (lines.length > 0) return lines;
    const worst: ILooseCut | null = isSheet(matter)
      ? tearSheet(matter, strains, breaks, second)
      : isVolume(matter)
        ? tearVolume(matter, strains, breaks, second)
        : tearCord(matter, strains, breaks, second);
    return worst ? [worst] : [];
  });
}

/** Whether a part never tears. */
function isWhole({ declared: { breaks, weaker } }: ILooseMatter): boolean {
  return breaks === undefined && weaker === undefined;
}

/** Part the piece that is drawn farthest beyond the bound. Its strain is the same all over it, so it parts in its middle. */
function tearCord(
  { mesh: { cells }, rest }: ILooseMatter,
  strains: ReadonlyMap<number, ILooseTension>,
  most: number,
  second: number,
): ILooseCut | null {
  let worst: ILooseTension | null = null;
  for (const own of strains.values())
    if (own.strain > most && (!worst || own.strain > worst.strain)) worst = own;
  if (!worst) return null;
  const { cell } = worst;
  const place: ILooseCut.IPlace = {
    cell,
    place: [0, 1, 2].map(
      (axis) => (rest[3 * cells[2 * cell] + axis] + rest[3 * cells[2 * cell + 1] + axis]) / 2,
    ),
  };
  return { from: place, to: place, second, statement: -1 };
}

function isSheet(matter: ILooseMatter): matter is ILooseSheet {
  return "sheet" in matter;
}

function isVolume(matter: ILooseMatter): matter is ILooseVolume {
  return "volume" in matter;
}
