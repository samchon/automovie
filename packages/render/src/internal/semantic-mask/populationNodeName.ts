/**
 * Name of the viewer group drawing the members of one population, which is
 * also its semantic mask id.
 */
export function populationNodeName(population: string): string {
  return `population:${population}`;
}
