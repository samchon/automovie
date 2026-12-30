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
import { createClearanceExhaustion } from "./createClearanceExhaustion";
import { createClearanceReadout } from "./createClearanceReadout";
import { prepareClearanceReader } from "./prepareClearanceReader";
import { readBallDistance } from "./readBallDistance";
import { upperSum } from "./upperSum";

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
    prepared?.reader !== undefined &&
    (prepared.allValid || (activeSelection !== undefined && prepared.invalid !== undefined)) &&
    near === limit &&
    places.length >= prepared.requiredPlaces
  ) {
    let selectionValid: boolean = true;
    if (activeSelection !== undefined) {
      const declaredLen: number = declared.length;
      for (let i: number = 0; i < activeSelection.length; ++i) {
        const idx: number = activeSelection[i]!;
        if (!(idx >= 0 && idx < declaredLen && (idx | 0) === idx) || prepared.invalid?.has(idx)) {
          selectionValid = false;
          break;
        }
      }
    }
    if (selectionValid) {
      const count: number =
        activeSelection !== undefined ? activeSelection.length : declared.length;
      const value: AutoMoviePhysicsClearanceReading.IReading[] = new Array(count);
      const warnings = readRows(value, prepared.reader, declared, activeSelection, places, limit,
        prepared.exhaustion, prepared.rows, undefined, prepared.aliases);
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
    // Invalid neighbours need positional findings, but they do not
    // invalidate the checks already made for this pair at preparation.
    if (prepared && (prepared.allValid ||
      (prepared.invalid !== undefined && !prepared.invalid.has(declaredIndex)))) continue;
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

  if (!prepared && limit !== undefined) {
    if (errors !== undefined) {
      const value: (Reading | null)[] = new Array(pairCount);
      const warnings = readCutoffRows(value, props, limit, activeSelection, lost);
      return warnings === undefined
        ? { success: false, value, errors }
        : { success: false, value, errors, warnings };
    }
    const value: Reading[] = new Array(pairCount);
    const warnings = readCutoffRows(value, props, limit, activeSelection);
    return warnings === undefined
      ? { success: true, value }
      : { success: true, value, warnings };
  }

  let reader: IClearanceReader;
  if (prepared !== undefined) {
    // With no usable pair, validation has already returned every row as lost.
    reader = prepared.reader!;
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
    reader = prepareClearanceReader(bodies, neededLinks);
  }

  const state = prepared?.exhaustion ?? createClearanceExhaustion();
  if (errors !== undefined) {
    const value: (Reading | null)[] = new Array(pairCount);
    const warnings = readRows(value, reader, declared, activeSelection, places, limit, state, prepared?.rows, lost, prepared?.aliases);
    return warnings === undefined
      ? { success: false, value, errors }
      : { success: false, value, errors, warnings };
  }
  const value: Reading[] = new Array(pairCount);
  const warnings = readRows(value, reader, declared, activeSelection, places, limit, state, prepared?.rows, undefined, prepared?.aliases);
  return warnings === undefined
    ? { success: true, value }
    : { success: true, value, warnings };
}

type Reading = AutoMoviePhysicsClearanceReading.IReading;

/** Screen a single pose before gathering the solids required by that pose. */
function readCutoffRows(
  value: (Reading | null)[],
  { bodies, places, pairs }: AutoMoviePhysicsClearanceReading.IProps,
  limit: number,
  selection?: readonly number[],
  lost?: ReadonlySet<number>,
): ReturnType<typeof createClearanceExhaustion>["warnings"] {
  const ball = createClearanceReadout();
  const scratch = { ball, point: new Float64Array(3), way: new Float64Array(3) };
  const pending: number[] = [];
  let needed: Set<number> | undefined;
  for (let i = 0; i < value.length; ++i) {
    if (lost?.has(i)) {
      value[i] = null;
      continue;
    }
    const { type, a, b, gap } = pairs[selection ? selection[i]! : i]!;
    const lower: number = readBallDistance(
      type, bodies.balls, a, b, places, 7 * a, 7 * b, scratch, ball,
    );
    // The row owns its witnesses. A later narrow rejection needs the
    // original ball witnesses even after the scratch has moved on.
    value[i] = {
      distance: lower, near: lower, far: Infinity, exact: false,
      pointA: { ...ball.pointA }, pointB: { ...ball.pointB }, normal: { ...ball.normal },
    };
    if (lower >= upperSum(gap, limit)) continue;
    pending.push(i);
    needed ??= new Set();
    needed.add(a);
    needed.add(b);
  }
  if (!needed) return undefined;
  const reader = prepareClearanceReader(bodies, needed, scratch);
  const state = createClearanceExhaustion();
  for (const i of pending) {
    const { type, a, b, gap } = pairs[selection ? selection[i]! : i]!;
    state.pair = i;
    value[i] = reader.readPair(type, a, b, gap, places, limit, state.onExhausted, value[i]!);
  }
  return state.warnings;
}

/**
 * Repeated selections share the first search in this pose. A position
 * from a previous pose can only match if it has already produced this
 * pair in the current selection. The table holds no witnesses or poses.
 */
function readRows(
  value: (Reading | null)[],
  reader: IClearanceReader,
  declared: AutoMoviePhysicsClearanceReading.IProps["pairs"],
  selection: readonly number[] | undefined,
  places: Float64Array,
  limit: number | undefined,
  state: ReturnType<typeof createClearanceExhaustion>,
  rows?: Uint32Array,
  lost?: ReadonlySet<number>,
  aliases?: Uint32Array,
): typeof state.warnings {
  state.warnings = undefined;
  let uncertainties: Map<number, number> | undefined;
  for (let i = 0; i < value.length; ++i) {
    if (lost?.has(i)) {
      value[i] = null;
      continue;
    }
    state.pair = i;
    const source = selection ? selection[i]! : i;
    const index = aliases?.[source] ? aliases[source]! - 1 : source;
    if ((selection || aliases) && rows) {
      const earlier = rows[index]!;
      const previous = earlier < i ? (selection ? selection[earlier]! : earlier) : -1;
      if (previous === index || aliases?.[previous] === index + 1) {
        value[i] = repeatReading(value[earlier]!);
        const uncertainty = uncertainties?.get(index);
        if (uncertainty !== undefined) state.onExhausted(uncertainty);
        continue;
      }
      rows[index] = i;
    }
    const pair = declared[index]!;
    state.uncertainty = undefined;
    value[i] = reader.readPair(pair.type, pair.a, pair.b, pair.gap, places, limit, state.onExhausted);
    if ((selection || aliases) && state.uncertainty !== undefined)
      (uncertainties ??= new Map()).set(index, state.uncertainty);
  }
  const warnings = state.warnings;
  state.warnings = undefined;
  return warnings;
}

/** Copy the vectors without evaluating the lazy residual or dropping its exact projection. */
function repeatReading(hit: Reading): Reading {
  const copy: Reading = {
    distance: hit.distance, near: hit.near, far: hit.far, exact: hit.exact,
    pointA: { ...hit.pointA }, pointB: { ...hit.pointB }, normal: { ...hit.normal },
  };
  if (hit.projection) Object.defineProperties(copy, {
    projection: { value: hit.projection },
    residual: Object.getOwnPropertyDescriptor(hit, "residual")!,
  });
  return copy;
}

interface IPreparedPairs {
  readonly reader: IClearanceReader | undefined;
  readonly rows: Uint32Array | undefined;
  readonly aliases?: Uint32Array | undefined;
  readonly selection?: readonly number[] | undefined;
  readonly faults: readonly (string | null)[];
  readonly allValid: boolean;
  readonly invalid?: ReadonlySet<number> | undefined;
  readonly requiredPlaces: number;
  readonly exhaustion: ReturnType<typeof createClearanceExhaustion>;
}
