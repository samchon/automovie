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
export function readClearances({
  bodies,
  pairs: declared,
  places,
  near,
}: AutoMoviePhysicsClearanceReading.IProps, prepared?: IPreparedPairs): IAutoMovieStagingResult<
  readonly AutoMoviePhysicsClearanceReading.IReading[],
  readonly (AutoMoviePhysicsClearanceReading.IReading | null)[]
> {
  const selection = prepared?.selection;
  const producer: string = "AutoMoviePhysicsClearanceReading.read";
  const limit: number | undefined = near !== undefined && near >= 0
    ? near
    : undefined;
  // Fast path for pre-validated prepared queries: skip per-pose link/solid/fault scans,
  // Set/errors allocation, and per-pair callback closures.
  if (
    prepared !== undefined &&
    prepared.allValid &&
    selection === undefined &&
    near === limit &&
    places.length >= prepared.requiredPlaces
  ) {
    const count: number = declared.length;
    const value: AutoMoviePhysicsClearanceReading.IReading[] = new Array(count);
    let warnings: IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>[] | undefined;
    let currentPair: number = 0;
    const onExhausted = (uncertainty: number): void => {
      warnings ??= [];
      warnings.push({
        ...clearanceFinding(producer, {
          kind: "undecided",
          segments: ["pairs", currentPair],
          value: uncertainty,
          expected: "Surface clearance refinement converged within the touch band",
          reason: `Pair ${currentPair} exhausted its surface-distance refinement budget with an uncertainty gap of ${uncertainty.toPrecision(4)} m.`,
          fix: "Subdivide the intersecting mesh faces or query with an explicit tolerance.",
        }),
        severity: "warning",
      });
    };
    for (let number: number = 0; number < count; ++number) {
      currentPair = number;
      const { type, a, b, gap } = declared[number]!;
      value[number] = prepared.reader.readPair(
        type,
        a,
        b,
        gap,
        places,
        limit,
        onExhausted,
      );
    }
    return warnings === undefined
      ? { success: true, value }
      : { success: true, value, warnings };
  }
  const pairs = selection === undefined
    ? declared
    : selection.map((i) => declared[i]!);
  const errors: IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>[] = [];
  if (near !== limit)
    errors.push(clearanceFinding(producer, {
      kind: "range",
      segments: ["near"],
      value: near!,
      expected: "A distance of 0 or more",
      reason: `The near limit is ${near}, which is below 0. Every distance is read in full.`,
      fix: "Give a near distance of 0 or more, or omit it.",
    }));
  if (places.length < 7 * bodies.links.length)
    errors.push(clearanceFinding(producer, {
      kind: "range",
      segments: ["places"],
      value: places.length,
      expected: `Seven numbers for each of the ${bodies.links.length} links`,
      reason: `The places have ${places.length} numbers, and ${bodies.links.length} links need ${7 * bodies.links.length}.`,
      fix: "Give the place and the attitude of every link.",
    }));
  const lost: Set<number> = new Set();
  for (const [number, pair] of pairs.entries()) {
    if (pair === undefined) {
      lost.add(number);
      const index: number = selection![number]!;
      errors.push(clearanceFinding(producer, {
        kind: "reference",
        segments: ["pairs", number],
        value: index,
        expected: `The index of one of the ${declared.length} prepared pairs`,
        reason: `The requested pair index ${index} is outside the prepared list.`,
        fix: "Name a pair that was prepared.",
      }));
      continue;
    }
    const { type, a, b } = pair;
    if (7 * Math.max(a, b) + 7 > places.length) lost.add(number);
    const ends: readonly (AutoMoviePhysicsClearancePreparing.ILink | undefined)[] = [
      bodies.links[a],
      bodies.links[b],
    ];
    const [first, second] = ends;
    if (first === undefined || second === undefined) {
      lost.add(number);
      const wrong: number = first === undefined ? a : b;
      errors.push(clearanceFinding(producer, {
        kind: "reference",
        segments: ["pairs", number, first === undefined ? "a" : "b"],
        value: wrong,
        expected: `The number of one of the ${bodies.links.length} links`,
        reason: `Pair ${number} names link ${wrong}, and there are ${bodies.links.length} links.`,
        fix: "Name a link that was prepared.",
      }));
      continue;
    }
    if (first.solids.length === 0 || second.solids.length === 0) {
      lost.add(number);
      const bare: number = first.solids.length === 0 ? a : b;
      errors.push(clearanceFinding(producer, {
        kind: "missing",
        segments: ["pairs", number, first.solids.length === 0 ? "a" : "b"],
        value: bare,
        expected: "A link with a solid",
        reason: `Link ${bare} of pair ${number} has no solid, so nothing of it is near or far.`,
        fix: "Give the link a solid, or leave the pair out.",
      }));
      continue;
    }
    const fault: string | null = prepared
      ? prepared.faults[selection?.[number] ?? number]!
      : clearanceFault(type, first.solids, second.solids);
    if (fault === null) continue;
    lost.add(number);
    errors.push(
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

  const reader: IClearanceReader = prepared?.reader ?? prepareClearanceReader(
    bodies, new Set(pairs.flatMap(({ a, b }, index) => lost.has(index) ? [] : [a, b])),
  );
  const warnings: IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>[] = [];
  if (errors.length > 0) {
    const value: readonly (AutoMoviePhysicsClearanceReading.IReading | null)[] = pairs.map((
      pair,
      number,
    ) => (lost.has(number) ? null : read(pair, number)));
    return warnings.length === 0
      ? { success: false, value, errors }
      : { success: false, value, errors, warnings };
  }
  const value: readonly AutoMoviePhysicsClearanceReading.IReading[] = pairs.map((
    pair,
    number,
  ) => read(pair, number));
  return warnings.length === 0
    ? { success: true, value }
    : { success: true, value, warnings };

  function read(
    { type, a, b, gap }: AutoMoviePhysicsClearanceReading.IProps["pairs"][number],
    number: number,
  ): AutoMoviePhysicsClearanceReading.IReading {
    return reader.readPair(type, a, b, gap, places, limit, (
      uncertainty: number,
    ): void => {
      warnings.push({
        ...clearanceFinding(producer, {
          kind: "undecided",
          segments: ["pairs", number],
          value: uncertainty,
          expected: "Surface clearance refinement converged within the touch band",
          reason: `Pair ${number} exhausted its surface-distance refinement budget with an uncertainty gap of ${uncertainty.toPrecision(4)} m.`,
          fix: "Subdivide the intersecting mesh faces or query with an explicit tolerance.",
        }),
        severity: "warning",
      });
    });
  }
}

interface IPreparedPairs {
  readonly reader: IClearanceReader;
  readonly selection: readonly number[] | undefined;
  readonly faults: readonly (string | null)[];
  readonly allValid: boolean;
  readonly requiredPlaces: number;
}
