import type { AutoMoviePhysicsClearance } from "../../services/AutoMoviePhysicsClearance";
import type { AutoMoviePhysicsClearancePreparing } from "../../services/AutoMoviePhysicsClearancePreparing";
import type { IClearanceReader } from "./IClearanceReader";
import { clearanceFault } from "./clearanceFault";
import { prepareClearanceReader } from "./prepareClearanceReader";
import { readClearances } from "./readClearances";

/** Keep the ordered pairs, the solids of their links and one narrowphase workspace across poses. */
export function prepareClearanceQuery(
  props: AutoMoviePhysicsClearance.IProps,
): AutoMoviePhysicsClearance.Reader {
  const pairs = props.pairs.map(({ type, a, b, gap }) => ({ type, a, b, gap }));
  const selected: Set<number> = new Set(pairs.flatMap(({ a, b }) => [a, b]));
  const bodies: AutoMoviePhysicsClearancePreparing.IPrepared = props.bodies;
  const { links } = bodies;
  const faults: readonly (string | null)[] = pairs.map(({ type, a, b }) =>
    links[a] && links[b]
      ? clearanceFault(type, links[a]!.solids, links[b]!.solids)
      : null,
  );
  let allValid: boolean = true;
  for (let i: number = 0; i < pairs.length; ++i) {
    const { a, b } = pairs[i]!;
    const first = links[a];
    const second = links[b];
    if (
      first === undefined ||
      second === undefined ||
      first.solids.length === 0 ||
      second.solids.length === 0 ||
      faults[i] !== null
    ) {
      allValid = false;
      break;
    }
  }
  const requiredPlaces: number = 7 * links.length;
  const reader: IClearanceReader = prepareClearanceReader(bodies, selected);
  return (places, near, selection) => readClearances(
    { bodies, pairs, places, ...(near === undefined ? {} : { near }) },
    { reader, faults, allValid, requiredPlaces, selection },
  );
}
