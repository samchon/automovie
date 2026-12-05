import {
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineText,
} from "@automovie/engine";

import type { IHumanSimulationMember } from "./IHumanSimulationMember";
import type { IGrip } from "./bind-human-simulation-grips/IGrip";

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

/** Visit each active reciprocal component once, as Box2D 8c661469's `b2SplitIsland` visits constraint islands. */
function labelComponents(
  directed: readonly ReadonlyMap<number, number>[],
  members: readonly Pick<IHumanSimulationMember, "subject">[],
): readonly (string | undefined)[] {
  const visited: Set<number> = new Set();
  const labels: (string | undefined)[] = [];
  for (const [member, edges] of directed.entries()) {
    if (edges.size === 0 || visited.has(member)) continue;
    const component: number[] = [member];
    visited.add(member);
    for (let index: number = 0; index < component.length; ++index) {
      const current: number = component[index]!;
      for (const partner of directed[current]!.keys())
        if (!visited.has(partner) && directed[partner]!.has(current)) {
          visited.add(partner);
          component.push(partner);
        }
    }
    if (component.length === 1) continue;
    const label: string = `grip:${component
      .map((place: number): string => members[place]!.subject)
      .sort(AutoMovieEngineText.compareCodeUnits)
      .join(",")}`;
    for (const place of component) labels[place] = label;
  }
  return labels;
}

interface IGripChange {
  gripper: number;
  gripped: number;
  delta: 1 | -1;
}
