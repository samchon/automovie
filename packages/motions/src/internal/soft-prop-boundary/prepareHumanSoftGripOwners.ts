import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";

import type { IHumanSoftGripAnchor } from "./IHumanSoftGripAnchor";
import { selectHumanSoftGripOwners } from "./selectHumanSoftGripOwners";

/**
 * Read discovered grip owners between authored closes and releases.
 *
 * The owners change only at a window's start or end, so they are selected once
 * per interval between consecutive bounds, at the interval's first bound, and
 * kept until a time outside it or an added grip overlapping it.
 */
export function prepareHumanSoftGripOwners(
  windows: readonly Pick<IHumanSoftGripAnchor, "start" | "end">[],
): IHumanSoftGripOwners {
  const bounds: number[] = [...new Set(windows.flatMap(({ start, end }) =>
    start < end ? [start, end] : [],
  ))].sort((left: number, right: number): number => left - right);
  const firstAfter: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      bounds.length,
      (index: number): number => bounds[index]!,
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
      // A close may be discovered after its interval has been read.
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
      const next: number = firstAfter(t);
      const start: number = bounds[next - 1] ?? -Infinity;
      epoch = {
        start,
        end: bounds[next] ?? Infinity,
        owners: selectHumanSoftGripOwners(entries, start),
      };
      return epoch.owners;
    },
  };
}

/** The grip windows discovered by one settlement. */
interface IHumanSoftGripOwners {
  /** Every added grip, in order. */
  readonly entries: readonly IHumanSoftGripAnchor[];

  /** Add a discovered grip. */
  add(grip: IHumanSoftGripAnchor): void;

  /** The owners active at a film second. */
  at(t: number): readonly IHumanSoftGripAnchor[];
}

/** An interval with an unchanged set of ordered owners. */
interface IOwnerEpoch {
  start: number;
  end: number;
  owners: readonly IHumanSoftGripAnchor[];
}
