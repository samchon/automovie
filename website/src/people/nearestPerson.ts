import { FIGURE_RANGES } from "./FIGURE_RANGES";
import type { IFigure, IPerson } from "./IPerson";

/**
 * The finished person who comes nearest to a figure.
 *
 * Only the same sex counts. Age, height and weight count alike, each as a share
 * of what its input spans.
 *
 * @param people At least one of the figure's sex.
 */
export function nearestPerson(figure: IFigure, people: readonly IPerson[]): IPerson {
  // A clicked cast entry keeps its identity even when the displayed measures tie.
  const [first, ...rest] = people.filter(({ sex }) => sex === figure.sex);
  return rest.reduce(
    (best, person) => (person === figure || distance(figure, person) < distance(figure, best) ? person : best),
    first!,
  );
}

/** Squared distance between two figures. */
function distance(a: IFigure, b: IFigure): number {
  let sum = 0;
  for (const name of ["age", "height", "weight"] as const) {
    const [low, high] = FIGURE_RANGES[name];
    const share = (a[name] - b[name]) / (high - low);
    sum += share * share;
  }
  return sum;
}
