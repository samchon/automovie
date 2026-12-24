import type {
  IAutoMovieFluidDomain,
  IAutoMovieViolationCollector,
} from "@automovie/interface";

import { inside } from "./inside";
import { integer } from "./integer";

/**
 * Check each safe integer coordinate before reading solidity; an in-grid solid
 * site appends a separate finding. Constant work borrows the domain and
 * collector without retaining them.
 */
export function site(
  out: IAutoMovieViolationCollector,
  path: string,
  domain: IAutoMovieFluidDomain,
  column: number,
  row: number,
): void {
  integer(
    out,
    `${path}.column`,
    "cell column",
    column,
    0,
    domain.grid.columns - 1,
  );
  integer(out, `${path}.row`, "cell row", row, 0, domain.grid.rows - 1);
  if (
    inside(column, domain.grid.columns) &&
    inside(row, domain.grid.rows) &&
    domain.solid[row * domain.grid.columns + column] === true
  )
    out.push(
      "type",
      path,
      `cell (${column}, ${row}) is solid and cannot host a declared source, drain, or emitter`,
      { column, row },
    );
}
