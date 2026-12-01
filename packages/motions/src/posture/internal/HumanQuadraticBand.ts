import type { IHumanQuadraticWorkspaceWork } from "./IHumanQuadraticWorkspaceWork";

/*
 * Equilibrated data: `P̄ = c D P D`, `q̄ = c D q`, `Ā = E A D`, `l̄ = E l`,
 * `ū = E u`, and soft weight `c w / E`.
 */
export interface IHumanQuadraticBandScaled {
  /*
   * The variables.
   */
  n: number;

  /*
   * The rows.
   */
  m: number;

  /*
   * The half-bandwidth.
   */
  band: number;

  /*
   * The scaled curvature's in-range upper band, without unused trailing
   * padding.
   */
  p: Float64Array[];

  /*
   * Admitted canonical P is exactly diagonal; finite positive Ruiz factors
   * preserve its off-diagonal signed zeros, and factors still use the full
   * band.
   */
  diagonal: boolean;

  /*
   * Packed sparse P positions with offset 0 first per row; absent metadata
   * uses the full band. Originally nonzero off-diagonal entries remain listed
   * after underflow.
   */
  pPattern?: IScaledPPattern;

  /*
   * The scaled linear term.
   */
  q: Float64Array;

  /*
   * Infinity norm of unchanged scaled q for every dual residual
   * normalization.
   */
  qNorm: number;

  /*
   * Infinity norm of q[i]/(c*d[i]), using the unchanged residual
   * multiplication order and its original nonfinite propagation.
   */
  unscaledQNorm: number;

  /*
   * Each row's first entry, compressed; `start[m]` is the entries' count.
   */
  start: Int32Array;

  /*
   * Each entry's variable.
   */
  cols: Int32Array;

  /*
   * Each entry's scaled coefficient.
   */
  vals: Float64Array;

  /*
   * One when a row's retained column indices are nondecreasing; duplicate
   * columns stay in their original order.
   */
  ordered: Uint8Array;

  /*
   * CSR entry position of a row with exactly one stored coefficient; -1 for
   * empty or multi-entry rows.
   */
  singleton: Int32Array;

  /*
   * Stable factor-only CSR positions for unordered rows; original row
   * products keep their original order.
   */
  factorOrder?: IScaledFactorOrder;

  /*
   * Column gathers preserving the original CSR contribution sequence for each
   * variable.
   */
  transpose: IScaledTranspose;

  /*
   * Each row's scaled lower end.
   */
  lo: Float64Array;

  /*
   * Each row's scaled upper end.
   */
  hi: Float64Array;

  /*
   * Each soft row's scaled weight; -1 for a hard row.
   */
  weight: Float64Array;

  /*
   * The variables' scaling `D`.
   */
  d: Float64Array;

  /*
   * The rows' scaling `E`.
   */
  e: Float64Array;

  /*
   * The cost's scaling.
   */
  c: number;

  /*
   * Each unchanged 1/(c*d[i]) for residual unit reversal; residual admission
   * retains the original overflowed-result handling.
   */
  unscale: Float64Array;
}

interface IPolishResult {
  x: Float64Array;
  z: Float64Array;
  y: Float64Array;
  products: Pick<IHumanQuadraticWorkspaceWork, PolishProductsResult>;
}

type PolishProductsResult = "rows" | "transpose";

type ResidualsKnown = "rows" | "transpose";

interface IScaledTranspose {
  /*
   * N+1 column offsets into the parallel source row and entry buffers.
   */
  start: Int32Array;

  /*
   * Original row index of each contribution, in original order within its
   * column.
   */
  rows: Int32Array;

  /*
   * Original CSR entry position supplying the current scaled coefficient.
   */
  entries: Int32Array;
}

interface IScaledFactorOrder {
  /*
   * Prefix positions of each row's factor-only order; ordered rows own
   * empty spans.
   */
  start: Int32Array;

  /*
   * Original CSR entry positions sorted by column then original position.
   */
  entries: Int32Array;
}

interface IScaledPPattern {
  /*
   * Exact numeric prefix positions of n curvature rows, with a final end.
   */
  start: Float64Array;

  /*
   * Increasing relative column offsets within each original curvature row.
   */
  offsets: Float64Array;
}
