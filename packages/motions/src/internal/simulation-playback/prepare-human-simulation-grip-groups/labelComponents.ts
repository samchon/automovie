import { AutoMovieCoreDependency, AutoMovieCoreText } from "@automovie/core";

import type { IHumanSimulationMember } from "../IHumanSimulationMember";

/**
 * Label each member of an active reciprocal grip component.
 *
 * Two members who grip each other are one component, as two bodies in contact
 * are one of MuJoCo's islands (`engine_island.c`). A member in no reciprocal
 * pair keeps no label.
 *
 * @param directed Each member's live grips, by gripped place and count.
 * @param members The simulated performers, in the window's order.
 * @returns Each member's component label, by place.
 */
export function labelComponents(
  directed: readonly ReadonlyMap<number, number>[],
  members: readonly Pick<IHumanSimulationMember, "subject">[],
): readonly (string | undefined)[] {
  const links: (readonly [number, number])[] = [];
  for (const [member, edges] of directed.entries())
    for (const partner of edges.keys())
      if (partner > member && directed[partner]!.has(member))
        links.push([member, partner]);
  const least: readonly number[] = AutoMovieCoreDependency.group(
    directed.length,
    links,
  );
  const components: Map<number, number[]> = new Map();
  for (const [place, group] of least.entries()) {
    const component: number[] | undefined = components.get(group);
    if (component === undefined) components.set(group, [place]);
    else component.push(place);
  }
  const labels: (string | undefined)[] = [];
  for (const component of components.values()) {
    if (component.length === 1) continue;
    const label: string = `grip:${component
      .map((place: number): string => members[place]!.subject)
      .sort(AutoMovieCoreText.compareCodeUnits)
      .join(",")}`;
    for (const place of component) labels[place] = label;
  }
  return labels;
}
