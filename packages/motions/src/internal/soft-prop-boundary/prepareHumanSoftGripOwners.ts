import { AutoMovieCoreKeyframeSearch } from "@automovie/core";

import type { IHumanSoftGripAnchor } from "./IHumanSoftGripAnchor";
import type { IHumanSoftGripOwners } from "./prepare-human-soft-grip-owners/IHumanSoftGripOwners";

/**
 * Prepare the discovered grip owners between authored closes and releases.
 *
 * The owners change only at a window's start or end, so each interval between
 * consecutive bounds holds the owners active at its first bound: each
 * particle's latest-starting grip, the last declared winning equal starts, in
 * declaration order. Adding a grip updates only the intervals it covers, once,
 * as Godot's animation key range reader visits only the crossed keys, and
 * replaces their lists instead of changing a list already read. Reading looks
 * the interval up and selects nothing.
 */
export function prepareHumanSoftGripOwners(
  windows: readonly Pick<IHumanSoftGripAnchor, "start" | "end">[],
): IHumanSoftGripOwners {
  // Each interval's first bound; the first interval precedes every bound.
  const starts: number[] = [
    -Infinity,
    ...[
      ...new Set(
        windows.flatMap(({ start, end }) => (start < end ? [start, end] : [])),
      ),
    ].sort((left: number, right: number): number => left - right),
  ];
  const firstAfter: (t: number) => number =
    AutoMovieCoreKeyframeSearch.prepareFirstAfter(
      starts.length,
      (index: number): number => starts[index]!,
    );
  const firstAtOrAfter: (t: number) => number =
    AutoMovieCoreKeyframeSearch.prepareFirstAtOrAfter(
      starts.length,
      (index: number): number => starts[index]!,
    );
  const entries: IHumanSoftGripAnchor[] = [];
  const owners: (readonly IHumanSoftGripAnchor[])[] = starts.map(
    (): readonly IHumanSoftGripAnchor[] => [],
  );
  return {
    entries,
    add: (grip: IHumanSoftGripAnchor): void => {
      entries.push(grip);
      // The intervals whose first bound the grip holds: start <= bound < end.
      const last: number = firstAtOrAfter(grip.end);
      for (
        let index: number = firstAtOrAfter(grip.start);
        index < last;
        ++index
      ) {
        const held: readonly IHumanSoftGripAnchor[] = owners[index]!;
        const previous: number = held.findIndex(
          ({ particle }: IHumanSoftGripAnchor): boolean =>
            particle === grip.particle,
        );
        if (previous !== -1 && grip.start < held[previous]!.start) continue;
        owners[index] = [
          ...held.filter((_, place: number): boolean => place !== previous),
          grip,
        ];
      }
    },
    at: (t: number): readonly IHumanSoftGripAnchor[] =>
      owners[firstAfter(t) - 1]!,
  };
}
