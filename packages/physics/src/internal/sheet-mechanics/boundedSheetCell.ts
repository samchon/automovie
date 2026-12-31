import { AutoMovieGeometryBinary64Operations } from "@automovie/geometry";
import type { IAutoMovieModelYieldSheet } from "@automovie/interface";

/**
 * Maximum material triangle diameter, m, under the declared motion bounds.
 *
 * At barycentric weights w, the weighted sum of squared distances to the
 * vertices is the sum over pairs of w_i w_j times their squared separation.
 * It is at most h²/3 for diameter h. Thus a stretch factor L gives error at
 * most L h / √3. If the derivative varies by K per metre, the linear term
 * cancels in the weighted sum and Taylor's remainder gives K h²/6 instead.
 * Either bound suffices. The errors at the vertices contribute only once.
 */
export function boundedSheetCell(
  { traction, compliance, tangentVariation, nodalError }: IAutoMovieModelYieldSheet.ISurfaceAccuracy,
  largest: number,
  breadth: number,
  cap: number,
): number {
  // An unbounded reference cannot set a finite position tolerance.
  if ((largest === Infinity && breadth === Infinity) || nodalError === Infinity || cap === 0) return 0;
  const { finiteBinary64Grid, integerSqrt } = AutoMovieGeometryBinary64Operations;
  // An infinite derivative bound gives no restriction on stretch and
  // conversely. Inextensibility needs no finite force bound.
  const smooth: number = tangentVariation ?? Infinity;
  const rigid: boolean = compliance === 0;
  const stretch: boolean = rigid || (compliance < Infinity && traction < Infinity);
  if (!stretch && smooth === Infinity) return 0;
  const [unit, panel, width, error, k, c, t, ceiling] = finiteBinary64Grid([
    1, largest < Infinity ? largest : 0, breadth < Infinity ? breadth : 0,
    nodalError, smooth < Infinity ? smooth : 0,
    stretch && !rigid ? compliance : 0, stretch && !rigid ? traction : 0, cap,
  ]);
  // Decide exhaustion before taking a root. Two adjacent panel areas
  // can have the same rounded side with the nodal demand between them.
  const area: bigint = panel! * unit!;
  const spent: bigint = 200n * error!;
  const fromWidth: boolean = largest === Infinity || (breadth < Infinity && width! * width! <= area);
  let room: bigint = fromWidth ? width! - spent : area - spent * spent;
  if (room < 0n) return 0;
  if (smooth === 0) return cap;
  if (room === 0n) return 0;
  // With no nodal error the squared stretch allowance already uses
  // the area. Taking a root and squaring it would lose exact ties.
  const useArea: boolean = !fromWidth && spent === 0n;
  let divisor: bigint = 1n;
  if (!fromWidth && (!useArea || smooth < Infinity)) {
    const side: bigint = integerSqrt(area);
    if (side * side === area) room = side - spent;
    // Rationalize √area - spent. Round only its denominator upward,
    // so even a difference below one grid step remains positive.
    else divisor = side + 1n + spent;
  }
  // Where a length is needed, room / (200 unit divisor) rounds it down.
  const square: bigint = unit! * unit!;
  const capSquare: bigint = ceiling! * ceiling!;
  let numerator: bigint = 0n;
  let denominator: bigint = 1n;
  if (smooth < Infinity) {
    numerator = 6n * room;
    denominator = 200n * k! * divisor;
    if (capSquare * denominator <= numerator * square) return cap;
  }
  if (stretch) {
    const loaded: bigint = square + c! * t!;
    const top: bigint = 3n * (useArea ? area : room * room) * square;
    const scaled: bigint = useArea ? loaded : loaded * divisor;
    const bottom: bigint = 40000n * scaled * scaled;
    if (top * denominator > numerator * bottom) {
      numerator = top;
      denominator = bottom;
      if (capSquare * denominator <= numerator * square) return cap;
    }
  }
  if (numerator === 0n) return 0;
  // Scale the squared ratio to retain 53 or 54 root bits, down to the
  // subnormal grid. Discard any extra bit before the exact conversion.
  const bits: number = numerator.toString(2).length - denominator.toString(2).length;
  const power: number = Math.max(-1074, Math.floor((bits - 1) / 2) - 52);
  const shift: bigint = BigInt(2 * power);
  const root: bigint = integerSqrt(
    shift < 0n ? (numerator << -shift) / denominator : numerator / (denominator << shift),
  );
  const significand: bigint = root >= (1n << 53n) ? root & ~1n : root;
  return AutoMovieGeometryBinary64Operations.roundDyadicQuotient(
    { significand, exponent: power },
    { significand: 1n, exponent: 0 },
  );
}
