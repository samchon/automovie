import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMoviePhysicsClearancePreparing } from "../../services/AutoMoviePhysicsClearancePreparing";
import type { AutoMoviePhysicsClearanceReading } from "../../services/AutoMoviePhysicsClearanceReading";
import type { IClearanceReader } from "./IClearanceReader";
import { clearanceFault } from "./clearanceFault";
import { clearanceFinding } from "./clearanceFinding";
import { prepareClearanceReader } from "./prepareClearanceReader";

/** Read each pair at one pose. A pair without a distance is named and has no reading. */
export function readClearances(
  props: AutoMoviePhysicsClearanceReading.IProps,
  prepared?: IPreparedPairs,
  selection?: readonly number[],
): IAutoMovieStagingResult<
  readonly AutoMoviePhysicsClearanceReading.IReading[],
  readonly (AutoMoviePhysicsClearanceReading.IReading | null)[]
> {
  const { bodies, pairs: declared, places, near } = props;
  const activeSelection: readonly number[] | undefined =
    selection ?? prepared?.selection;
  const producer: string = "AutoMoviePhysicsClearanceReading.read";
  const limit: number | undefined =
    near !== undefined && near >= 0 ? near : undefined;

  // Fast path for pre-validated prepared queries (both full-list and in-range selections):
  // skips per-pose link/solid/fault scans, Set/errors/warnings arrays, selection.map,
  // and per-call exhaustion closure allocation.
  if (
    prepared !== undefined &&
    prepared.allValid &&
    near === limit &&
    places.length >= prepared.requiredPlaces
  ) {
    let selectionValid: boolean = true;
    if (activeSelection !== undefined) {
      const declaredLen: number = declared.length;
      for (let i: number = 0; i < activeSelection.length; ++i) {
        const idx: number = activeSelection[i]!;
        if (!(idx >= 0 && idx < declaredLen && (idx | 0) === idx)) {
          selectionValid = false;
          break;
        }
      }
    }
    if (selectionValid) {
      const count: number =
        activeSelection !== undefined ? activeSelection.length : declared.length;
      const value: AutoMoviePhysicsClearanceReading.IReading[] = new Array(count);
      const exhaustState: IExhaustionState =
        prepared.exhaustion ?? createExhaustionState(producer);
      exhaustState.warnings = undefined;
      for (let number: number = 0; number < count; ++number) {
        exhaustState.pair = number;
        const pair =
          activeSelection !== undefined
            ? declared[activeSelection[number]!]!
            : declared[number]!;
        value[number] = prepared.reader.readPair(
          pair.type,
          pair.a,
          pair.b,
          pair.gap,
          places,
          limit,
          exhaustState.onExhausted,
        );
      }
      const warnings = exhaustState.warnings;
      exhaustState.warnings = undefined;
      return warnings === undefined
        ? { success: true, value }
        : { success: true, value, warnings };
    }
  }

  const pairCount: number =
    activeSelection !== undefined ? activeSelection.length : declared.length;
  let errors:
    | IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>[]
    | undefined;
  let lost: Set<number> | undefined;
  const pushError = (
    finding: IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>,
  ): void => {
    errors ??= [];
    errors.push(finding);
  };
  const markLost = (number: number): void => {
    lost ??= new Set();
    lost.add(number);
  };
  if (near !== limit)
    pushError(
      clearanceFinding(producer, {
        kind: "range",
        segments: ["near"],
        value: near!,
        expected: "A distance of 0 or more",
        reason: `The near limit is ${near}, which is below 0. Every distance is read in full.`,
        fix: "Give a near distance of 0 or more, or omit it.",
      }),
    );
  if (places.length < 7 * bodies.links.length)
    pushError(
      clearanceFinding(producer, {
        kind: "range",
        segments: ["places"],
        value: places.length,
        expected: `Seven numbers for each of the ${bodies.links.length} links`,
        reason: `The places have ${places.length} numbers, and ${bodies.links.length} links need ${7 * bodies.links.length}.`,
        fix: "Give the place and the attitude of every link.",
      }),
    );
  for (let number: number = 0; number < pairCount; ++number) {
    const declaredIndex: number =
      activeSelection !== undefined ? activeSelection[number]! : number;
    const pair = declared[declaredIndex];
    if (pair === undefined) {
      markLost(number);
      pushError(
        clearanceFinding(producer, {
          kind: "reference",
          segments: ["pairs", number],
          value: declaredIndex,
          expected: `The index of one of the ${declared.length} prepared pairs`,
          reason: `The requested pair index ${declaredIndex} is outside the prepared list.`,
          fix: "Name a pair that was prepared.",
        }),
      );
      continue;
    }
    const { type, a, b } = pair;
    if (7 * Math.max(a, b) + 7 > places.length) markLost(number);
    const first: AutoMoviePhysicsClearancePreparing.ILink | undefined =
      bodies.links[a];
    const second: AutoMoviePhysicsClearancePreparing.ILink | undefined =
      bodies.links[b];
    if (first === undefined || second === undefined) {
      markLost(number);
      const wrong: number = first === undefined ? a : b;
      pushError(
        clearanceFinding(producer, {
          kind: "reference",
          segments: ["pairs", number, first === undefined ? "a" : "b"],
          value: wrong,
          expected: `The number of one of the ${bodies.links.length} links`,
          reason: `Pair ${number} names link ${wrong}, and there are ${bodies.links.length} links.`,
          fix: "Name a link that was prepared.",
        }),
      );
      continue;
    }
    if (first.solids.length === 0 || second.solids.length === 0) {
      markLost(number);
      const bare: number = first.solids.length === 0 ? a : b;
      pushError(
        clearanceFinding(producer, {
          kind: "missing",
          segments: ["pairs", number, first.solids.length === 0 ? "a" : "b"],
          value: bare,
          expected: "A link with a solid",
          reason: `Link ${bare} of pair ${number} has no solid, so nothing of it is near or far.`,
          fix: "Give the link a solid, or leave the pair out.",
        }),
      );
      continue;
    }
    const fault: string | null = prepared
      ? prepared.faults[declaredIndex]!
      : clearanceFault(type, first.solids, second.solids);
    if (fault === null) continue;
    markLost(number);
    pushError(
      clearanceFinding(producer, {
        kind: "unsupported",
        segments: ["pairs", number],
        value: null,
        expected: "Two links whose solids have a distance",
        reason: fault,
        fix: "State the pair with another solid, or leave it out.",
      }),
    );
  }

  if (pairCount === 0 || lost?.size === pairCount)
    return errors === undefined
      ? { success: true, value: [] }
      : { success: false, value: new Array<null>(pairCount).fill(null), errors };

  let reader: IClearanceReader;
  if (prepared !== undefined) {
    reader = prepared.reader;
  } else {
    const neededLinks: Set<number> = new Set();
    for (let number: number = 0; number < pairCount; ++number) {
      if (lost !== undefined && lost.has(number)) continue;
      const pair =
        activeSelection !== undefined
          ? declared[activeSelection[number]!]!
          : declared[number]!;
      neededLinks.add(pair.a);
      neededLinks.add(pair.b);
    }
    reader = prepareClearanceReader(bodies, neededLinks, limit !== undefined);
  }

  const exhaustState: IExhaustionState =
    prepared?.exhaustion ?? createExhaustionState(producer);
  exhaustState.warnings = undefined;

  if (errors !== undefined) {
    const value: (AutoMoviePhysicsClearanceReading.IReading | null)[] =
      new Array(pairCount);
    for (let number: number = 0; number < pairCount; ++number) {
      if (lost !== undefined && lost.has(number)) {
        value[number] = null;
        continue;
      }
      exhaustState.pair = number;
      const pair =
        activeSelection !== undefined
          ? declared[activeSelection[number]!]!
          : declared[number]!;
      value[number] = reader.readPair(
        pair.type,
        pair.a,
        pair.b,
        pair.gap,
        places,
        limit,
        exhaustState.onExhausted,
      );
    }
    const warnings = exhaustState.warnings;
    exhaustState.warnings = undefined;
    return warnings === undefined
      ? { success: false, value, errors }
      : { success: false, value, errors, warnings };
  }

  const value: AutoMoviePhysicsClearanceReading.IReading[] = new Array(pairCount);
  for (let number: number = 0; number < pairCount; ++number) {
    exhaustState.pair = number;
    const pair =
      activeSelection !== undefined
        ? declared[activeSelection[number]!]!
        : declared[number]!;
    value[number] = reader.readPair(
      pair.type,
      pair.a,
      pair.b,
      pair.gap,
      places,
      limit,
      exhaustState.onExhausted,
    );
  }
  const warnings = exhaustState.warnings;
  exhaustState.warnings = undefined;
  return warnings === undefined
    ? { success: true, value }
    : { success: true, value, warnings };
}

interface IExhaustionState {
  pair: number;
  warnings:
    | IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>[]
    | undefined;
  readonly onExhausted: (uncertainty: number) => void;
}

function createExhaustionState(producer: string): IExhaustionState {
  const state: IExhaustionState = {
    pair: 0,
    warnings: undefined,
    onExhausted: (uncertainty: number): void => {
      state.warnings ??= [];
      state.warnings.push({
        ...clearanceFinding(producer, {
          kind: "undecided",
          segments: ["pairs", state.pair],
          value: uncertainty,
          expected: "Surface clearance refinement converged within the touch band",
          reason: `Pair ${state.pair} exhausted its surface-distance refinement budget with an uncertainty gap of ${uncertainty.toPrecision(4)} m.`,
          fix: "Subdivide the intersecting mesh faces or query with an explicit tolerance.",
        }),
        severity: "warning",
      });
    },
  };
  return state;
}

interface IPreparedPairs {
  readonly reader: IClearanceReader;
  readonly selection?: readonly number[] | undefined;
  readonly faults: readonly (string | null)[];
  readonly allValid: boolean;
  readonly requiredPlaces: number;
  readonly exhaustion?: IExhaustionState;
}
