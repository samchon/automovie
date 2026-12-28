import type {
  AutoMovieVector3Tuple,
  IAutoMovieContourLoft64,
  IAutoMovieCubicBezierCurve64,
} from "@automovie/interface";
import type {
  IAutoMovieRecoveryTensorFamiliesInput,
  IAutoMovieRecoveryTensorFamily,
} from "../contracts";

import { matchesRecoveryPoint } from "../curve-conversion/matchesRecoveryPoint";

/**
 * Tell why a tensor family cannot take over its declared contour groups, or
 * null when it can. The saved curves map a name to null when several curves
 * share it.
 */
export function checkRecoveryTensorFamily(
  bundle: IAutoMovieRecoveryTensorFamiliesInput,
  family: IAutoMovieRecoveryTensorFamily,
  curves: ReadonlyMap<string, IAutoMovieCubicBezierCurve64 | null>,
  names: ReadonlySet<string>,
  owned: ReadonlyMap<string, string>,
): string | null {
  if (
    names.has(family.id) ||
    family.geometry.topologyDomain !== family.id ||
    family.boundaries.length !== 2 ||
    family.replacedGroups.length === 0
  )
    return "Unique tensor family identities, an ordinary chain and both end-curve bindings required";
  const claimed: Set<string> = new Set();
  const chain: IAutoMovieRecoveryTensorFamily["replacedGroups"][number][] = [
    ...family.replacedGroups,
  ].sort((a, b): number => a.interval - b.interval);
  const ends: string[] = [];
  let previous: { interval: number; after: number } | undefined;
  for (const [index, address] of chain.entries()) {
    const key: string = `${address.interval}:${address.group}`;
    const interval: IAutoMovieContourLoft64.IInterval | undefined =
      bundle.loft.intervals?.[address.interval];
    const group: IAutoMovieContourLoft64.IInterval["groups"][number] | undefined =
      interval?.groups[address.group];
    if (
      interval === undefined ||
      !group?.supported ||
      group.before.length !== 1 ||
      group.after.length !== 1 ||
      owned.has(key) ||
      claimed.has(key)
    )
      return "Tensor families must partition supported ordinary groups without duplicate ownership";
    claimed.add(key);
    const before: IAutoMovieContourLoft64.ISection["loops"][number] | undefined =
      bundle.loft.sections[address.interval]?.loops[group.before[0]!];
    const after: IAutoMovieContourLoft64.ISection["loops"][number] | undefined =
      bundle.loft.sections[address.interval + 1]?.loops[group.after[0]!];
    if (
      before === undefined ||
      after === undefined ||
      before.winding !== after.winding
    )
      return "An ordinary tensor family requires compatible material winding on both banks";
    if (
      previous !== undefined &&
      (address.interval !== previous.interval + 1 ||
        group.before[0] !== previous.after)
    )
      return "A tensor family must own one consecutive ordinary contour chain";
    if (
      bundle.loft.events.some(
        (event: IAutoMovieContourLoft64.IEvent): boolean =>
          event.beforeMm === interval.beforeMm &&
          event.afterMm === interval.afterMm &&
          (event.before.includes(group.before[0]!) ||
            event.after.includes(group.after[0]!)),
      )
    )
      return "A critical event cannot be delegated to an ordinary tensor family";
    previous = { interval: address.interval, after: group.after[0]! };
    if (index === 0) ends.push(before.curve.name);
    if (index === chain.length - 1) ends.push(after.curve.name);
  }
  const [first, second] = family.boundaries;
  if (
    first!.curveName === second!.curveName ||
    !ends.includes(first!.curveName) ||
    !ends.includes(second!.curveName)
  )
    return "Tensor boundary bindings must name the actual first and last delegated curves";
  for (const boundary of family.boundaries) {
    const curve: IAutoMovieCubicBezierCurve64 | null | undefined = curves.get(
      boundary.curveName,
    );
    if (curve === null)
      return "One saved curve name has multiple coefficient owners";
    if (
      curve === undefined ||
      !curve.closed ||
      curve.unit !== "mm" ||
      curve.phaseUnit !== "normalized" ||
      curve.spans.length !== boundary.controlIds.length ||
      curve.phaseIntervals.length !== boundary.phaseIntervals.length ||
      curve.phaseIntervals.some(
        (width: number, i: number): boolean =>
          width !== boundary.phaseIntervals[i],
      )
    )
      return "Tensor end curve and saved contour authority disagree";
    for (const [span, ids] of boundary.controlIds.entries()) {
      if (ids.length !== 4)
        return "A tensor end span requires four coefficient IDs";
      for (const [k, id] of ids.entries()) {
        const point: (typeof family.geometry.controls)[number] | undefined =
          family.geometry.controls[id];
        const saved: Readonly<AutoMovieVector3Tuple> = curve.spans[span]![k]!;
        if (
          point === undefined ||
          !matchesRecoveryPoint(saved, point)
        )
          return "Tensor endpoint coefficients do not share the published curve's forward unit authority";
      }
    }
  }
  return null;
}
