import { AutoMovieEngineText } from "@automovie/engine";

import type { IHumanSimulationMember } from "../IHumanSimulationMember";

/**
 * Label each member of an active reciprocal grip component.
 *
 * Visits each component once, as Box2D 8c661469's `b2SplitIsland` visits
 * constraint islands. A member in no reciprocal pair keeps no label.
 *
 * @param directed Each member's live grips, by gripped place and count.
 * @param members The simulated performers, in the window's order.
 * @returns Each member's component label, by place.
 */
export function labelComponents(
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
