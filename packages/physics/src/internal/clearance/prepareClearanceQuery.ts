import type { AutoMoviePhysicsClearance } from "../../services/AutoMoviePhysicsClearance";
import type { AutoMoviePhysicsClearancePreparing } from "../../services/AutoMoviePhysicsClearancePreparing";
import type { IClearanceReader } from "./IClearanceReader";
import { clearanceFault } from "./clearanceFault";
import { prepareClearanceReader } from "./prepareClearanceReader";
import { readClearances } from "./readClearances";

/** Own the selected link data, ordered pairs and one narrowphase workspace across poses. */
export function prepareClearanceQuery(
  props: AutoMoviePhysicsClearance.IProps,
): AutoMoviePhysicsClearance.Reader {
  const pairs = props.pairs.map(({ type, a, b, gap }) => ({ type, a, b, gap }));
  const selected: Set<number> = new Set(pairs.flatMap(({ a, b }) => [a, b]));
  const source: AutoMoviePhysicsClearancePreparing.IPrepared = props.bodies;
  const bodies: AutoMoviePhysicsClearancePreparing.IPrepared = structuredClone({
    links: source.links.map((link, i) => selected.has(i) ? link : { parent: -1, line: null, solids: [] }),
    trees: source.trees.map((row, i) => selected.has(i) ? row : []),
    cores: source.cores.map((row, i) => selected.has(i) ? row : []),
    balls: source.balls,
    faults: source.faults,
  });
  const { links } = bodies;
  const faults: readonly (string | null)[] = pairs.map(({ type, a, b }) =>
    links[a] && links[b] ? clearanceFault(type, links[a]!.solids, links[b]!.solids) : null,
  );
  const reader: IClearanceReader = prepareClearanceReader(bodies, selected);
  return (places, near, selection) => readClearances(
    { bodies, pairs, places, ...(near === undefined ? {} : { near }) },
    { reader, faults, selection },
  );
}
