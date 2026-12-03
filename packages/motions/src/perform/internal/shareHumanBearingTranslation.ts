import { AutoMovieEngineMath, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieBinary64Dyadic,
  IAutoMovieMotionHumanPreparedPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_BEARING_TRANSLATION_ZERO as ZERO } from "./HUMAN_BEARING_TRANSLATION_ZERO";

/** Compare two placed root translations throughout the same film window. */
export function shareHumanBearingTranslation(
  own: IAutoMovieMotionHumanPreparedPosture.IRigidTranslation,
  theirs: IAutoMovieMotionHumanPreparedPosture.IRigidTranslation | undefined,
): boolean {
  if (theirs === undefined || own.cells.length !== theirs.cells.length) return false;
  const opening: IAutoMovieMotionHumanPreparedPosture.IRigidTranslationCell["minimumJerk"] = own.cells[0].minimumJerk;
  const otherOpening: IAutoMovieMotionHumanPreparedPosture.IRigidTranslationCell["minimumJerk"] = theirs.cells[0].minimumJerk;
  if (opening === undefined && otherOpening === undefined)
    return own.cells.length === 1 && shareQuadraticTranslation(own.cells[0], theirs.cells[0]);
  if (opening === undefined || otherOpening === undefined) return false;

  const separation: readonly bigint[] = own.cells.length === 1 ? [] : AXES.map(
    (axis): bigint => dyadicUnits(opening.position[axis]) - dyadicUnits(otherOpening.position[axis]),
  );
  let moving: boolean = false;
  for (const [i, cell] of own.cells.entries()) {
    const other: IAutoMovieMotionHumanPreparedPosture.IRigidTranslationCell = theirs.cells[i]!;
    const first: IAutoMovieMotionHumanPreparedPosture.IRigidTranslationCell["minimumJerk"] = cell.minimumJerk;
    const second: IAutoMovieMotionHumanPreparedPosture.IRigidTranslationCell["minimumJerk"] = other.minimumJerk;
    if (first === undefined || second === undefined ||
        cell.origin !== other.origin || first.end !== second.end ||
        first.terms.some((term, p): boolean => !AutoMovieEngineVector3.equals(term, second.terms[p]!)))
      return false;
    // Identical moving terms prove fixed separation within the cell. A later
    // cell also needs the same constant separation at its actual opening key.
    if (i !== 0 && AXES.some((axis, a): boolean =>
      dyadicUnits(first.position[axis]) - dyadicUnits(second.position[axis]) !== separation[a],
    )) return false;
    moving ||= first.terms.some((term): boolean => !AutoMovieEngineVector3.equals(term, ZERO));
  }
  return moving;
}

/** Compare the nonconstant powers of two affine or quadratic cells. */
function shareQuadraticTranslation(own: IAutoMovieMotionHumanPreparedPosture.IRigidTranslationCell, theirs: IAutoMovieMotionHumanPreparedPosture.IRigidTranslationCell): boolean {
  if (!AXES.some((axis): boolean =>
    own.linear[axis] !== 0 || own.quadratic[axis] !== 0,
  )) return false;
  if (!AXES.every((axis): boolean => own.quadratic[axis] === theirs.quadratic[axis]))
    return false;

  // For Q(t - o)^2 + L(t - o) + C, the film-time linear term is L - 2Qo.
  // Compare its exact dyadic value so rebasing cannot round away a difference.
  const shift: bigint = own.origin === theirs.origin || AXES.every((axis): boolean => own.quadratic[axis] === 0)
    ? 0n
    : dyadicUnits(own.origin) - dyadicUnits(theirs.origin);
  return AXES.every((axis): boolean => {
    const quadratic: number = own.quadratic[axis];
    const first: number = own.linear[axis];
    const second: number = theirs.linear[axis];
    if (quadratic === 0 || shift === 0n) return first === second;
    const linear: bigint = dyadicUnits(first) - dyadicUnits(second);
    return (linear << BINARY64_GRID_POWER) === 2n * dyadicUnits(quadratic) * shift;
  });
}

/** Express one finite binary64 coefficient in units of its smallest subnormal. */
function dyadicUnits(value: number): bigint {
  if (value === 0) return 0n;
  const { significand, exponent }: IAutoMovieBinary64Dyadic =
    AutoMovieEngineMath.decomposeFiniteBinary64(value);
  return significand << (BINARY64_GRID_POWER + BigInt(exponent));
}

const AXES: readonly (keyof IAutoMovieVector3)[] = ["x", "y", "z"];

const BINARY64_GRID_POWER: bigint = 1074n;
