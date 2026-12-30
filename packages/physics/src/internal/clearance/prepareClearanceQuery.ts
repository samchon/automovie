import type { AutoMoviePhysicsClearance } from "../../services/AutoMoviePhysicsClearance";
import type { AutoMoviePhysicsClearancePreparing } from "../../services/AutoMoviePhysicsClearancePreparing";
import { clearanceFault } from "./clearanceFault";
import { createClearanceExhaustion } from "./createClearanceExhaustion";
import { prepareClearanceReader } from "./prepareClearanceReader";
import { readClearances } from "./readClearances";

/** Keep the ordered pairs, the solids of their links and one narrowphase workspace across poses. */
export function prepareClearanceQuery(
  props: AutoMoviePhysicsClearance.IProps,
): AutoMoviePhysicsClearance.Reader {
  if (props.pairs.length === 0) {
    const bodies = props.bodies;
    const required = 7 * bodies.links.length;
    return (places, near, selection) =>
      places.length >= required && (near === undefined || near >= 0) && !selection?.length
        ? { success: true, value: [] }
        : readClearances({ bodies, pairs: [], places, near }, undefined, selection);
  }
  const pairs = props.pairs.map(({ type, a, b, gap }) => ({ type, a, b, gap }));
  const selected: Set<number> = new Set();
  const bodies: AutoMoviePhysicsClearancePreparing.IPrepared = props.bodies;
  const { links } = bodies;
  const faults: (string | null)[] = new Array(pairs.length);
  let invalid: Set<number> | undefined;
  const firstByPair: Map<string, number> | undefined = pairs.length > 1 ? new Map() : undefined;
  // Zero denotes an original row. A duplicate stores its first index plus one.
  let aliases: Uint32Array | undefined;
  for (let i: number = 0; i < pairs.length; ++i) {
    const { type, a, b, gap } = pairs[i]!;
    const key: string = firstByPair ? `${type}/${a}/${b}/${gap}` : "";
    const initial: number | undefined = firstByPair?.get(key);
    if (initial !== undefined) {
      (aliases ??= new Uint32Array(pairs.length))[i] = initial + 1;
      faults[i] = null;
      continue;
    }
    const first = links[a];
    const second = links[b];
    const fault: string | null =
      first !== undefined && second !== undefined
        ? clearanceFault(type, first.solids, second.solids)
        : null;
    faults[i] = fault;
    if (
      first === undefined ||
      second === undefined ||
      first.solids.length === 0 ||
      second.solids.length === 0 ||
      fault !== null
    ) {
      (invalid ??= new Set()).add(i);
    } else {
      firstByPair?.set(key, i);
      selected.add(a);
      selected.add(b);
    }
  }
  const requiredPlaces: number = 7 * links.length;
  const preparedState = {
    reader: selected.size ? prepareClearanceReader(bodies, selected) : undefined,
    rows: selected.size ? new Uint32Array(pairs.length) : undefined,
    aliases,
    faults,
    allValid: invalid === undefined,
    invalid,
    requiredPlaces,
    exhaustion: createClearanceExhaustion(),
  };
  const queryProps: {
    bodies: AutoMoviePhysicsClearancePreparing.IPrepared;
    pairs: typeof pairs;
    places: Float64Array;
    near: number | undefined;
  } = {
    bodies,
    pairs,
    places: EMPTY_PLACES,
    near: undefined,
  };
  return (places, near, selection) => {
    queryProps.places = places;
    queryProps.near = near;
    try {
      return readClearances(queryProps, preparedState, selection);
    } finally {
      queryProps.places = EMPTY_PLACES;
    }
  };
}

const EMPTY_PLACES: Float64Array = new Float64Array(0);
