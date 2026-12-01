import type { IAutoMovieEntry } from "@automovie/interface";
import { AutoMovieEngineText } from "@automovie/engine";

import type { bindHumanSimulationGrips } from "./bindHumanSimulationGrips";

/*
 * The coupled groups of a simulated window at each step: performers who grip
 * each other while both still track are fitted together against one snapshot,
 * each connected set of such pairs one group.
 *
 * A one-way grip is no group: its receiver is read where the solver put it,
 * which the engine's individual fit already does. The label names the group's
 * members, so a step's group is the same string wherever it holds.
 * Parameter grips: Every grip of the window.
 * Parameter releases: Each simulated performer's release step; past the interval
 * count for one never released.
 * Parameter end: The last step the solver may own a segment.
 * Returns: Each step's labels by performer; a step without a group is absent.
 */
export function coupleHumanSimulationGrips(
  grips: readonly coupleHumanSimulationGrips.IGrip[],
  releases: ReadonlyMap<string, number>,
  end: number,
): Map<number, Map<string, string>> {
  const groups: Map<number, Map<string, string>> = new Map();
  for (let step: number = 1; step <= end; step++) {
    const active: readonly coupleHumanSimulationGrips.IGrip[] = grips.filter(
      (grip: coupleHumanSimulationGrips.IGrip): boolean =>
        grip.from <= step &&
        step <= grip.to &&
        step < releases.get(grip.subject)! &&
        step < releases.get(grip.partner)!,
    );
    const parent: IAutoMovieEntry<string, string>[] = [];
    function find(subject: string): string {
      const up: string = parent.find((entry: IAutoMovieEntry<string, string>): boolean => entry.key === subject)!.value;
      return up === subject ? subject : find(up);
    }
    for (const grip of active)
      if (
        active.some(
          (other: coupleHumanSimulationGrips.IGrip): boolean =>
            other.subject === grip.partner && other.partner === grip.subject,
        )
      ) {
        for (const subject of [grip.subject, grip.partner])
          if (!parent.some((entry: IAutoMovieEntry<string, string>): boolean => entry.key === subject)) {
const at: number = parent.findIndex((entry: IAutoMovieEntry<string, string>): boolean => entry.key === subject);
const next: IAutoMovieEntry<string, string> = { key: subject, value: subject };
if (at < 0) parent.push(next);
else parent[at] = next;
}
        const a: string = find(grip.subject);
        const b: string = find(grip.partner);
        if (a !== b) {
const next: IAutoMovieEntry<string, string> = { key: a < b ? b : a, value: a < b ? a : b };
const at: number = parent.findIndex((entry: IAutoMovieEntry<string, string>): boolean => entry.key === next.key);
if (at < 0) parent.push(next);
else parent[at] = next;
}
      }
    if (parent.length === 0) continue;
    const members: IAutoMovieEntry<string, string[]>[] = [];
    for (const subject of parent.map((entry: IAutoMovieEntry<string, string>): string => entry.key))
      {
const next: IAutoMovieEntry<string, string[]> = { key: find(subject), value: [
        ...(members.find((entry: IAutoMovieEntry<string, string[]>): boolean => entry.key === find(subject))?.value ?? []),
        subject,
      ] };
const at: number = members.findIndex((entry: IAutoMovieEntry<string, string[]>): boolean => entry.key === next.key);
if (at < 0) members.push(next);
else members[at] = next;
}
    const labels: Map<string, string> = new Map();
    for (const set of members.map((entry: IAutoMovieEntry<string, string[]>): string[] => entry.value))
      for (const subject of set)
        labels.set(
          subject,
          `grip:${[...set].sort(AutoMovieEngineText.compareCodeUnits).join(",")}`,
        );
    groups.set(step, labels);
  }
  return groups;
}

/*
 * What a coupling reads of a grip.
 */
export namespace coupleHumanSimulationGrips {
  /*
   * A grip's two performers and its steps.
   */
  export type IGrip = Pick<
    bindHumanSimulationGrips.IGrip,
    "subject" | "partner" | "from" | "to"
  >;
}
