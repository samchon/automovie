import type {
  IAutoMovieRecoveryAnalyticRealization,
  IAutoMovieRecoveryLevel,
  IAutoMovieRecoveryLocalContinuationPreparation,
  IAutoMovieRecoveryMeshSections,
  IAutoMovieRecoveryOpenArcAddress,
  IAutoMovieRecoveryOpenContinuation,
  IAutoMovieRecoveryOpenContinuationEdge,
  IAutoMovieRecoveryOpenCurveTip,
} from "../contracts";

import { invalidRecoveryOpenLevel } from "./invalidRecoveryOpenLevel";

/**
 * Prepares ordinary continuation maps after applying analytic ownership.
 *
 * Every saved arc needs a record in each interval it borders: a pair, a point
 * where it ends, an unresolved group, or its group at a height where curves
 * change, which the bundle's levels hold.
 */
export function prepareRecoveryLocalContinuation(
  bundle: IAutoMovieRecoveryMeshSections,
  graph: IAutoMovieRecoveryOpenContinuation,
  analytic?: IAutoMovieRecoveryAnalyticRealization,
): IAutoMovieRecoveryLocalContinuationPreparation.IResult {
  const resolved: boolean = graph.resolutionMm > 0 && graph.resolutionMm < Infinity;
  if (
    graph.intervals.length !== bundle.reports.length - 1 ||
    graph.orientations.length !== bundle.reports.length ||
    !resolved ||
    !Number.isSafeInteger(graph.maxVerticesPerRun) ||
    graph.maxVerticesPerRun < 4
  )
    throw new Error(
      "A complete source-free open-continuation sidecar is required",
    );
  for (const key of ["sourceIdentity", "sourceSelectionIdentity"] as const) {
    const expected: string | undefined = bundle.policy[key];
    const actual: string | undefined = graph[key];
    if (expected === undefined || expected.length === 0 || actual !== expected)
      throw new Error(
        "Open continuation source identities must match the saved mesh sections",
      );
  }
  const { frame } = graph;
  const { policy } = bundle;
  if ((policy.sourceOrientationSign !== 1 && policy.sourceOrientationSign !== -1) ||
    (frame && (frame.sourceOrientationSign !== policy.sourceOrientationSign ||
      (["axis", "reference"] as const).some((axis): boolean =>
        frame[axis].length !== 3 || policy[axis].length !== 3 ||
        frame[axis].some((value: number, i: number): boolean => value !== policy[axis][i])))))
    throw new Error("Open continuation must use the saved directed source frame");
  const expectedSides: Map<number, { heightMm: number; side: "below" | "above" }> = new Map();
  for (const level of bundle.levels ?? []) {
    if (Object.is(level.beforeMm, level.afterMm) ||
      expectedSides.has(level.beforeMm) || expectedSides.has(level.afterMm))
      throw new Error("Open continuation level addresses must be unique");
    expectedSides.set(level.beforeMm, { heightMm: level.coordinateMm, side: "below" });
    expectedSides.set(level.afterMm, { heightMm: level.coordinateMm, side: "above" });
  }
  if (graph.stations.length !== bundle.reports.length ||
    bundle.loft.sections.length !== bundle.reports.length ||
    invalidRecoveryOpenLevel(bundle) !== null)
    throw new Error(
      "Open continuation station addresses must match the saved mesh sections",
    );
  for (const [i, report] of bundle.reports.entries()) {
    for (const sign of graph.orientations[i] ?? [])
      if (sign !== null && sign !== 1 && sign !== -1)
        throw new Error("Orientation witnesses must align with saved arcs");
    const mapped: { heightMm: number; side: "below" | "above" } | undefined = expectedSides.get(report.coordinateMm);
    const expected = {
      coordinateMm: report.coordinateMm,
      heightMm: mapped?.heightMm ?? report.coordinateMm,
      side: mapped?.side ?? null,
    };
    const actual = graph.stations[i]!;
    const representable: boolean = Math.abs(report.coordinateMm) < Infinity;
    if (
      !representable || !Object.is(bundle.loft.sections[i]!.coordinateMm, report.coordinateMm) ||
      (i > 0 && report.coordinateMm <= bundle.reports[i - 1]!.coordinateMm) ||
      !Object.is(actual.coordinateMm, expected.coordinateMm) ||
      !Object.is(actual.heightMm, expected.heightMm) ||
      actual.side !== expected.side
    )
      throw new Error(
        "Open continuation station addresses must match the saved mesh sections",
      );
  }
  function key(n: IAutoMovieRecoveryOpenArcAddress): string {
    return `${n.section}:${n.arc}`;
  }
  const outgoing: Map<string, IAutoMovieRecoveryOpenContinuationEdge> =
      new Map(),
    incoming: Map<string, IAutoMovieRecoveryOpenContinuationEdge> = new Map();
  const starts: Map<string, IAutoMovieRecoveryOpenCurveTip> = new Map(),
    ends: Map<string, IAutoMovieRecoveryOpenCurveTip> = new Map();
  const levels: Map<number, IAutoMovieRecoveryLevel> = new Map(
    (bundle.levels ?? []).map(
      (level: IAutoMovieRecoveryLevel): [number, IAutoMovieRecoveryLevel] => [
        level.beforeMm,
        level,
      ],
    ),
  );
  let pairs: number = 0,
    unsupportedGroups: number = 0,
    unsupportedGroupsWithOpenArcs: number = 0;
  function address(section: number, arc: number): void {
    if (!Number.isSafeInteger(arc) || arc < 0 || arc >= bundle.reports[section]!.open.length)
      throw new Error(
        "Open curve address does not match saved coefficient authority",
      );
  }
  for (let i: number = 0; i < graph.intervals.length; i++) {
    const interval: IAutoMovieRecoveryOpenContinuation["intervals"][number] =
      graph.intervals[i]!;
    if (
      interval.beforeSection !== i ||
      interval.afterSection !== i + 1 ||
      graph.orientations[i]?.length !== bundle.reports[i]!.open.length
    )
      throw new Error(
        "Open continuation must address every adjacent saved section exactly",
      );
    const seen: [Set<number>, Set<number>] = [new Set(), new Set()];
    function claim(side: 0 | 1, arc: number): void {
      address(i + side, arc);
      if (seen[side].has(arc))
        throw new Error("Open adjacency records overlap");
      seen[side].add(arc);
    }
    for (const [pairOrdinal, pair] of interval.pairs.entries()) {
      if (typeof pair.reverseAfter !== "boolean")
        throw new Error("Open continuation requires a directed pair");
      claim(0, pair.before);
      claim(1, pair.after);
      if (analytic?.openPairs.has(`${i}:${pairOrdinal}`)) continue;
      const edge: IAutoMovieRecoveryOpenContinuationEdge = {
        before: { section: i, arc: pair.before },
        after: { section: i + 1, arc: pair.after },
        reverse: pair.reverseAfter,
        pairOrdinal,
      };
      if (outgoing.has(key(edge.before)) || incoming.has(key(edge.after)))
        throw new Error(
          "Ordinary open continuation has multiple incident strips",
        );
      outgoing.set(key(edge.before), edge);
      incoming.set(key(edge.after), edge);
      pairs++;
    }
    for (const tip of interval.tips ?? []) {
      if (tip.side !== "before" && tip.side !== "after")
        throw new Error("Open continuation requires a directed tip");
      const side: 0 | 1 = tip.side === "before" ? 0 : 1;
      claim(side, tip.arc);
      (side === 0 ? ends : starts).set(
        key({ section: i + side, arc: tip.arc }),
        tip,
      );
    }
    const level: IAutoMovieRecoveryLevel | undefined = levels.get(
      bundle.reports[i]!.coordinateMm,
    );
    if (level?.afterMm === bundle.reports[i + 1]!.coordinateMm && level.pieces) {
      const continuing: Map<number, number> = new Map();
      for (const { before, after, continues } of level.pieces) {
        if (continues && before.length === 1 && after.length === 1)
          continuing.set(before[0]!, after[0]!);
        else {
          for (const arc of before) claim(0, arc);
          for (const arc of after) claim(1, arc);
        }
      }
      if (interval.pairs.length !== continuing.size ||
        interval.pairs.some(({ before, after }): boolean => continuing.get(before) !== after))
        throw new Error("Open continuation pairs must match the saved level pieces");
    }
    for (const [groupOrdinal, group] of interval.unresolved.entries()) {
      for (const arc of group.before) claim(0, arc);
      for (const arc of group.after) claim(1, arc);
      if (analytic?.openUnresolved.has(`${i}:${groupOrdinal}`)) continue;
      unsupportedGroups++;
      if (group.before.length || group.after.length)
        unsupportedGroupsWithOpenArcs++;
    }
    if (
      seen[0].size !== bundle.reports[i]!.open.length ||
      seen[1].size !== bundle.reports[i + 1]!.open.length
    )
      throw new Error(
        "Open adjacency omits a saved arc rather than reporting its local uncertainty",
      );
  }
  if (graph.orientations.at(-1)?.length !== bundle.reports.at(-1)!.open.length)
    throw new Error("Orientation witnesses must align with saved arcs");
  return {
    key,
    outgoing,
    incoming,
    starts,
    ends,
    pairs,
    unsupportedGroups,
    unsupportedGroupsWithOpenArcs,
  };
}
