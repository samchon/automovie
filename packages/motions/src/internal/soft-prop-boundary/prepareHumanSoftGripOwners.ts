import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";

import type { IHumanSoftGripAnchor } from "./IHumanSoftGripAnchor";
import { selectHumanSoftGripOwners } from "./selectHumanSoftGripOwners";

/** Read discovered grip owners between authored closes and releases. */
export function prepareHumanSoftGripOwners(
  windows: readonly Pick<IHumanSoftGripAnchor, "start" | "end">[],
): IHumanSoftGripOwners {
  const events: number[] = [...new Set(windows.flatMap(({ start, end }) =>
    start < end ? [start, end] : [],
  ))].sort((left: number, right: number): number => left - right);
  const firstAfter: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      events.length,
      (index: number): number => events[index]!,
    );
  const entries: IHumanSoftGripAnchor[] = [];
  let epoch: IOwnerEpoch | undefined = {
    start: -Infinity,
    end: Infinity,
    owners: [],
  };
  return {
    entries,
    add: (grip: IHumanSoftGripAnchor): void => {
      entries.push(grip);
      // A close may be discovered after its boundary has been observed.
      if (
        epoch !== undefined &&
        grip.start < grip.end &&
        grip.start < epoch.end &&
        epoch.start < grip.end
      )
        epoch = undefined;
    },
    at: (t: number): readonly IHumanSoftGripAnchor[] => {
      if (epoch !== undefined && epoch.start <= t && t < epoch.end)
        return epoch.owners;
      if (Number.isNaN(t)) return selectHumanSoftGripOwners(entries, t);
      const next: number = firstAfter(t);
      epoch = {
        start: events[next - 1] ?? -Infinity,
        end: events[next] ?? Infinity,
        owners: selectHumanSoftGripOwners(entries, t),
      };
      return epoch.owners;
    },
  };
}

/** The grip windows discovered by one settlement. */
interface IHumanSoftGripOwners {
  readonly entries: readonly IHumanSoftGripAnchor[];
  add(grip: IHumanSoftGripAnchor): void;
  at(t: number): readonly IHumanSoftGripAnchor[];
}

/** An interval with an unchanged set of ordered owners. */
interface IOwnerEpoch {
  start: number;
  end: number;
  owners: readonly IHumanSoftGripAnchor[];
}
