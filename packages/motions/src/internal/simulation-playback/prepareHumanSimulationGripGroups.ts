import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";

import type { IHumanSimulationMember } from "./IHumanSimulationMember";
import type { IGrip } from "./bind-human-simulation-grips/IGrip";
import type { IGripChange } from "./prepare-human-simulation-grip-groups/IGripChange";
import { labelComponents } from "./prepare-human-simulation-grip-groups/labelComponents";

/** Bind the connected components of mutual grips at their change steps. */
export function prepareHumanSimulationGripGroups(
  grips: readonly Pick<IGrip, "gripper" | "gripped" | "start" | "end">[],
  releases: readonly number[],
  members: readonly Pick<IHumanSimulationMember, "subject">[],
): (step: number) => readonly (string | undefined)[] {
  const edits: Map<number, IGripChange[]> = new Map();
  for (const { gripper, gripped, start, end } of grips) {
    const stop: number = Math.min(end, releases[gripper]!, releases[gripped]!);
    if (stop <= start || gripper === gripped) continue;
    append(start, { gripper, gripped, delta: 1 });
    append(stop, { gripper, gripped, delta: -1 });
  }
  const empty: readonly (string | undefined)[] = [];
  if (edits.size === 0) return (): readonly (string | undefined)[] => empty;

  const directed: Map<number, number>[] = members.map(
    (): Map<number, number> => new Map(),
  );
  const steps: number[] = [];
  const groups: (readonly (string | undefined)[])[] = [];
  for (const step of [...edits.keys()].sort((a, b): number => a - b)) {
    let changed: boolean = false;
    for (const { gripper, gripped, delta } of edits.get(step)!) {
      const edges: Map<number, number> = directed[gripper]!;
      const before: number = edges.get(gripped) ?? 0;
      const after: number = before + delta;
      if (after === 0) edges.delete(gripped);
      else edges.set(gripped, after);
      if ((before === 0 || after === 0) && directed[gripped]!.has(gripper))
        changed = true;
    }
    if (!changed) continue;
    steps.push(step);
    groups.push(labelComponents(directed, members));
  }
  const after: (step: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      steps.length,
      (index: number): number => steps[index]!,
    );
  return (step: number): readonly (string | undefined)[] =>
    groups[after(step) - 1] ?? empty;

  function append(step: number, change: IGripChange): void {
    const at: IGripChange[] | undefined = edits.get(step);
    if (at === undefined) edits.set(step, [change]);
    else at.push(change);
  }
}

