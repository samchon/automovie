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
 */
export function judgeRenderCosts(
  pictures: readonly (readonly IAutoMovieRenderCost[])[],
  limits: readonly IAutoMovieRenderCostLimit[],
  most: number = Infinity,
): IAutoMovieResult<
  readonly IAutoMovieRenderCostVerdict[],
  IAutoMovieConstraintError,
  readonly IAutoMovieRenderCostVerdict[]
> {
  const known: Map<string, (IAutoMovieRenderCost | undefined)[]> = new Map();
  for (const [at, costs] of pictures.entries())
    for (const cost of costs) {
      let row: (IAutoMovieRenderCost | undefined)[] | undefined = known.get(
        cost.name,
      );
      if (row === undefined) {
        row = pictures.map((): undefined => undefined);
        known.set(cost.name, row);
      }
      row[at] = cost;
    }
  const errors: IAutoMovieConstraintError[] = [];
  const limited: Set<string> = new Set();
  const value: IAutoMovieRenderCostVerdict[] = [];
  for (const [index, limit] of limits.entries()) {
    const row: (IAutoMovieRenderCost | undefined)[] | undefined = known.get(
      limit.cost,
    );
    if (row === undefined) {
      const names: string = [...known.keys()].join(", ");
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
    limited.add(limit.cost);
    value.push(judge(row, limit, most));
  }
  for (const [name, row] of known)
    if (!limited.has(name))
      value.push({ ...judge(row, null, most), cost: name });
  return errors.length === 0
    ? { success: true, value }
    : { success: false, value, errors };
}

/** Share of a value its named owners explain before the rest is left out. */
const EXPLAINED: number = 0.8;

/** Judge one cost over all pictures. */
function judge(
  row: readonly (IAutoMovieRenderCost | undefined)[],
  limit: IAutoMovieRenderCostLimit | null,
  most: number,
): IAutoMovieRenderCostVerdict {
  const first: IAutoMovieRenderCost = row.find(
    (cost): cost is IAutoMovieRenderCost => cost !== undefined,
  )!;
  const measured: { cost: IAutoMovieRenderCost; value: number }[] = row
    .flatMap((cost) =>
      cost === undefined || cost.value === null ? [] : [{ cost, value: cost.value }],
    )
    .sort((a, b): number => a.value - b.value);
  const complete: boolean = measured.length === row.length;
  const at: { cost: IAutoMovieRenderCost; value: number } | undefined = complete
    ? measured[Math.max(0, Math.ceil((limit?.share ?? 1) * row.length) - 1)]
    : undefined;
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
    owners: over ? explain(at!.cost.owners ?? [], at!.value, most) : [],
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
