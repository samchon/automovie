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
  let best: IPerson | undefined;
  let closest: number | undefined;
  for (const person of people) {
    // A clicked cast entry keeps its identity even when the displayed measures tie.
    if (person === figure) return person;
    if (person.sex !== figure.sex) continue;
    if (!best) {
      best = person;
      continue;
    }
    closest ??= distance(figure, best);
    const score = distance(figure, person);
    if (score < closest) {
      best = person;
      closest = score;
    }
  }
  return best!;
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
