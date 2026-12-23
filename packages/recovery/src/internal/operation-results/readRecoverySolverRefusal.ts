import { RecoverySolverRefusal } from "./RecoverySolverRefusal";

/**
 * Read a caught error as a stopped solve, or null when it reports a broken
 * contract, a programming error or a failure of a caller's callback.
 */
export function readRecoverySolverRefusal(error: unknown): RecoverySolverRefusal | null {
  if (error instanceof RecoverySolverRefusal) return error;
  if (!(error instanceof Error) || error.name !== "Error") return null;
  const termination: RecoverySolverRefusal["termination"] | undefined =
    GEOMETRY_TERMINATIONS.get(error.message);
  return termination === undefined
    ? null
    : new RecoverySolverRefusal(termination, error.message, { cause: error });
}

/**
 * Stops of the matrix operations of `@automovie/geometry`, which throws plain
 * errors for them.
 *
 * @todo Missing in `@automovie/geometry`: an error of `decomposeSingularMatrix`,
 *   `reduceQrDesign`, the matrix products and the adjacent binary64 step that
 *   carries an `AutoMovieSolverTermination`. Reading that field then replaces
 *   this table.
 */
const GEOMETRY_TERMINATIONS: ReadonlyMap<string, RecoverySolverRefusal["termination"]> = new Map([
  ["singular-matrix: nonempty dimensions and work budgets required", "exhausted"],
  ["singular-matrix: orthogonality sweep budget exhausted", "exhausted"],
  ["singular-matrix: singular values are not representable", "nonfinite"],
  ["singular-matrix: measured reconstruction residual exceeds budget", "stalled"],
  ["qr-design: rectangular rows and bounded work required", "exhausted"],
  ["qr-design: unrepresentable orthogonal rotation", "nonfinite"],
  ["qr-design: unrepresentable transformed cell", "nonfinite"],
  ["qr-design: unrepresentable orthogonal residual", "nonfinite"],
  ["matrix3: vector product is not representable", "nonfinite"],
  ["matrix3: product is not representable", "nonfinite"],
  ["Adjacent binary64 needs a representable value.", "nonfinite"],
  ["Adjacent binary64 beyond the largest finite magnitude is an overflowing infinity.", "nonfinite"],
]);
