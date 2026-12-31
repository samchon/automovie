import type { IAssemblyOverlap } from "../collision-inspection/IAssemblyOverlap";
import type { IDrawFault } from "../draw-faults/IDrawFault";

/**
 * Tell the overlaps of the parts of a model that no fit states, as one warning, and the pairs of
 * which physics could not decide it, as another one.
 *
 * Each names the first pair and counts them, since the parts of one row overlap alike.
 *
 * @param overlaps The pairs by the ids of their parts.
 * @param end What the model does while they overlap, such as the joint that stands at
 *   an end of its range. Absent, they overlap as built.
 */
export function tellPartOverlaps(
  model: string,
  overlaps: readonly IAssemblyOverlap[],
  end?: string,
): readonly IDrawFault[] {
  const known: readonly IAssemblyOverlap[] = overlaps.filter(({ depth }): boolean => depth !== null);
  const unknown: readonly IAssemblyOverlap[] = overlaps.filter(({ depth }): boolean => depth === null);
  const where: string = end === undefined ? "" : ` with ${end}`;
  return [
    ...tell("parts-overlap", known, ({ depth }): string =>
      `lie ${depth!.toPrecision(3)} m or more in each other${where}, which no fit of the model states`,
    ),
    ...tell("parts-undecided", unknown, (): string =>
      `may lie in each other${where} deeper than a fit of the model states, which could not be decided`,
    ),
  ];

  function tell(
    code: string,
    pairs: readonly IAssemblyOverlap[],
    say: (first: IAssemblyOverlap) => string,
  ): readonly IDrawFault[] {
    const [first] = pairs;
    if (first === undefined) return [];
    return [{
      code: end === undefined ? code : `${code}-at-end`,
      ...(end !== undefined && { about: end }),
      category: "warning",
      message: `The parts "${first.first}" and "${first.second}" of the model "${model}" ${say(first)}${
        pairs.length === 1 ? "" : `. ${pairs.length} pairs of its parts do so`
      }. They are drawn as they stand.`,
    }];
  }
}
