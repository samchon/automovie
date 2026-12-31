import type {
  IAutoMovieConstraintError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieRenderCost } from "../../renderBudgetPreflight/IAutoMovieRenderCost";
import type { IAutoMovieRenderCostLimit } from "../../renderBudgetPreflight/IAutoMovieRenderCostLimit";
import type { IAutoMovieRenderCostVerdict } from "../../renderBudgetPreflight/IAutoMovieRenderCostVerdict";

/**
 * Judge the costs of measured pictures by the limits a production states.
 *
 * A limit is inclusive and holds for its share of the pictures. A picture
 * without a value leaves the cost not measured, and a cost without a limit is
 * told as such. A limit on a name no picture measured is an error with the
 * known names; the other limits are still judged.
 *
 * @param pictures Costs of each measured picture.
 * @param limits What the production allows.
 * @param most Most owners named for one cost.
 * @param includeUnlimited Include costs without a limit in the returned list.
 */
export function judgeRenderCosts(
  pictures: readonly (readonly IAutoMovieRenderCost[])[],
  limits: readonly IAutoMovieRenderCostLimit[],
  most: number = Infinity,
  includeUnlimited: boolean = true,
): IAutoMovieResult<
  readonly IAutoMovieRenderCostVerdict[],
  IAutoMovieConstraintError,
  readonly IAutoMovieRenderCostVerdict[]
> {
  const limited: Set<string> = new Set();
  const ranked: Set<string> = new Set();
  for (const limit of limits) {
    limited.add(limit.cost);
    if ((limit.share ?? 1) !== 1) ranked.add(limit.cost);
  }
  const known: Map<string, IRow> = new Map();
  for (const [at, costs] of pictures.entries())
    for (const cost of costs) {
      const name: string = cost.name;
      const row: IRow | undefined = known.get(name);
      if (row === undefined) {
        known.set(name, { last: at, costs: [cost] });
        continue;
      }
      if (!includeUnlimited && !limited.has(name)) continue;
      if (row.last === at) row.costs[row.costs.length - 1] = cost;
      else {
        row.last = at;
        row.costs.push(cost);
      }
    }
  const errors: IAutoMovieConstraintError[] = [];
  let names: string | undefined;
  const value: IAutoMovieRenderCostVerdict[] = [];
  for (const [index, limit] of limits.entries()) {
    const row: IRow | undefined = known.get(limit.cost);
    if (row === undefined) {
      names ??= [...known.keys()].join(", ");
      errors.push({
        domain: "constraint",
        kind: "type",
        severity: "error",
        path: `$input.limits[${index}].cost`,
        value: limit.cost,
        expected: `One of ${names}`,
        reason: `No picture measures a cost named "${limit.cost}", so its limit judges nothing.`,
        fix: `Name one of ${names}.`,
      });
      continue;
    }
    value.push(judge(row, pictures.length, ranked.has(limit.cost), limit, most));
  }
  if (includeUnlimited)
    for (const [name, row] of known)
      if (!limited.has(name))
        value.push(judge(row, pictures.length, false, null, most));
  return errors.length === 0
    ? { success: true, value }
    : { success: false, value, errors };
}

/** Share of a value its named owners explain before the rest is left out. */
const EXPLAINED: number = 0.8;

/** One observation per picture that supplied this name, in picture order. */
interface IRow {
  last: number;
  readonly costs: IAutoMovieRenderCost[];
  measured?: IMeasurement[];
}

interface IMeasurement {
  readonly cost: IAutoMovieRenderCost;
  readonly value: number;
  owners?: IAutoMovieRenderCost.IOwner[];
}

/** A missing picture invalidates every rank. Keep the last tie at the maximum. */
function measure(row: IRow, count: number, ranked: boolean): IMeasurement[] {
  if (row.costs.length !== count) return [];
  const measured: IMeasurement[] = [];
  for (const cost of row.costs) {
    const value: number | null = cost.value;
    if (value === null) return [];
    if (ranked) measured.push({ cost, value });
    else if (measured[0] === undefined || value >= measured[0].value)
      measured[0] = { cost, value };
  }
  if (ranked) measured.sort((a, b): number => a.value - b.value);
  return measured;
}

/** Judge one cost over all pictures. Reuse its ranking for every limit. */
function judge(
  row: IRow,
  count: number,
  ranked: boolean,
  limit: IAutoMovieRenderCostLimit | null,
  most: number,
): IAutoMovieRenderCostVerdict {
  const first: IAutoMovieRenderCost = row.costs[0]!;
  row.measured ??= measure(row, count, ranked);
  const measured: IMeasurement[] = row.measured;
  const at: IMeasurement | undefined =
    measured[Math.max(0, Math.ceil((limit?.share ?? 1) * measured.length) - 1)];
  const over: boolean = at !== undefined &&
    limit !== null &&
    at.value > limit.maximum;
  return {
    cost: first.name,
    unit: first.unit,
    limit,
    value: at?.value ?? null,
    verdict:
      at === undefined
        ? "not measured"
        : limit === null
          ? "without a limit"
          : over
            ? "over"
            : "inside",
    owners: over
      ? (at!.owners ??= explain(at!.cost.owners ?? [], at!.value, most))
      : [],
  };
}

/** The largest owners until they explain most of the value. */
function explain(
  owners: readonly IAutoMovieRenderCost.IOwner[],
  value: number,
  most: number,
): IAutoMovieRenderCost.IOwner[] {
  const named: IAutoMovieRenderCost.IOwner[] = [];
  let sum: number = 0;
  for (
    const owner of
    [...owners].sort((a, b): number => (b.value ?? 0) - (a.value ?? 0))
  ) {
    if (sum >= EXPLAINED * value || named.length >= most) break;
    named.push(owner);
    sum += owner.value ?? 0;
  }
  return named;
}
