import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
} from "@automovie/interface";

import type { AutoMoviePhysicsClearance } from "../../services/AutoMoviePhysicsClearance";
import type { AutoMoviePhysicsClearancePreparing } from "../../services/AutoMoviePhysicsClearancePreparing";
import type { IClearanceReader } from "./IClearanceReader";
import { clearanceFault } from "./clearanceFault";
import { clearanceFinding } from "./clearanceFinding";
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
  for (let i: number = 0; i < pairs.length; ++i) {
    selected.add(pairs[i]!.a);
    selected.add(pairs[i]!.b);
  }
  const bodies: AutoMoviePhysicsClearancePreparing.IPrepared = props.bodies;
  const { links } = bodies;
  const faults: (string | null)[] = new Array(pairs.length);
  let allValid: boolean = true;
  for (let i: number = 0; i < pairs.length; ++i) {
    const { type, a, b } = pairs[i]!;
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
      allValid = false;
    }
  }
  const requiredPlaces: number = 7 * links.length;
  const reader: IClearanceReader = prepareClearanceReader(bodies, selected);
  const producer: string = "AutoMoviePhysicsClearanceReading.read";
  const exhaustion: {
    pair: number;
    warnings:
      | IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>[]
      | undefined;
    readonly onExhausted: (uncertainty: number) => void;
  } = {
    pair: 0,
    warnings: undefined,
    onExhausted: (uncertainty: number): void => {
      exhaustion.warnings ??= [];
      exhaustion.warnings.push({
        ...clearanceFinding(producer, {
          kind: "undecided",
          segments: ["pairs", exhaustion.pair],
          value: uncertainty,
          expected: "Surface clearance refinement converged within the touch band",
          reason: `Pair ${exhaustion.pair} exhausted its surface-distance refinement budget with an uncertainty gap of ${uncertainty.toPrecision(4)} m.`,
          fix: "Subdivide the intersecting mesh faces or query with an explicit tolerance.",
        }),
        severity: "warning",
      });
    },
  };
  const preparedState = {
    reader,
    faults,
    allValid,
    requiredPlaces,
    exhaustion,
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
