import {
  AutoMovieGeometryBinary64Operations,
  AutoMovieGeometryMath,
  AutoMovieGeometrySheetMeshOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieBinary64Dyadic,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMoviePhysicsSheetMechanics } from "../../services/AutoMoviePhysicsSheetMechanics";
import { cantileverBendingLength } from "../cloth-properties/cantileverBendingLength";
import type { IFinding } from "../findings/IFinding";
import { createFinding } from "../findings/createFinding";
import { measureProperty } from "../findings/measureProperty";
import { boundedSheetCell } from "./boundedSheetCell";

/** Share of the extent of a sheet by which a place may miss, the position limit of spatial approximations. */
const MISSES: number = 0.005;

/**
 * Error of a place in units of `h² / λ`, for cells `h` across a straight bend of the length `λ`.
 *
 * Cells of the angles `ψ` from the plumb line obey `ψ(i-1) - 2 ψ(i) + ψ(i+1) = V(i) h² sin ψ(i) / B`
 * with the weight `V` below them for each metre of width, and half a cell lies between a clamp and the
 * middle of the first one. For a long sheet that is clamped level, the second-order error of the free end
 * is `√2 / 24` across and `1 / 12 + √2 / 24` down, 0.15 together. Where the tension falls off within the
 * bend it is up to 0.20, and up to 0.24 at a clamp that leans 30 degrees upward. These two are the greatest values
 * of a calculation over a range of depths and no proof between them.
 *
 * Farther upward a long sheet comes near to buckling and has no such constant. One of the depth `L` up to its
 * bending length `c` keeps this one at every clamp. An error `e` of the angles turns them by at most `(L / c)³ / 4`
 * of its greatest value again, also on a single row, so it cannot grow. With all of these turns a place misses by
 * `0.24 (L / c)³ h² / L` at most, which is no more than `0.24 h² / λ` there.
 */
const BENDS: number = 1 / 4;

/** Largest observed strip error in cells, rounded up from 0.337 at a clamp leaning 30 degrees upward. */
const FOLDS: number = 0.34;

/**
 * Material diameter from supplied motion bounds or estimated spacing at rest, m.
 * Report the unresolved motion error with every positive spacing estimate.
 *
 * All loads together, spread over all panels, give the areal density and with it the bending length. A cell is
 * never longer than half of that, since free folds are as wide.
 *
 * Tension narrows a bend to `λ = √(B / T)`, and the limit asks for `h² <= 0.02 E λ` with the extent `E`. The
 * tension is known only where the whole weight `W` hangs from one hold. Across the whole breadth `S` of a sheet
 * that is evenly deep below it, it is `W / S` there. Below a convex one of uneven depth it is up to twice as much.
 * A known transverse extent also bounds the depth of each strip. Without a measured hold the
 * estimate for unknown tension is `E / 68`.
 *
 * The rest are estimates, which take the error of a straight bend. Around a force `P` at one point the tension
 * falls off with the distance `r` as `P / (α r)`, where `α` is the angle that the sheet takes up around it. The
 * bend is as wide as its distance at `λ = α B / P`. An acute corner narrows this sector. Below a hold of
 * the width `b` the tension is `W / b`, or falls off as around a point until the breadth is full, whichever bends
 * wider.
 *
 * Estimate the force at an end from the mass outside the hold's projection. A convex sheet measures
 * across the hold as a concave function along the breadth. The least fraction of area below the hold
 * is `(b / S)²` at an end, and `b / S` at the centre. All carried mass may lie beside the hold too.
 * This bounds the mass outside that strip. Support reactions can also carry moments.
 *
 * At a point the law gives the size of the bend and no bound of the error. A plate turns freely about a point, but
 * the cells that are held there keep their slope. The moment for the angle `θ` over a held spot of the radius `r` is
 * `4 π B θ / ln(R / r)` within the reach `R`, so it fades only with the logarithm of the cells and shorter ones do
 * not help. The bend around a load has the curvature `P / (4 π B) ln(R / r)`, which grows with it too.
 *
 * Moving the interval or a weight changes the moment about each end.
 * A measured mass centre allows for the resulting unequal end forces.
 */
export function sheetCellLength(
  { bend, mass: spread, carried: placed, forms, gravity, hold, accuracy }: AutoMoviePhysicsSheetMechanics.ICellLengthProps,
): AutoMoviePhysicsSheetMechanics.ICellLengthResult {
  // Scale both masses together if their sum overflows. The shares stay unchanged.
  const total: number = spread + placed;
  const massPower: number = total === Infinity && spread < Infinity && placed < Infinity ? 1 : 0;
  const mass: number = massPower ? spread / 2 : spread;
  const carried: number = massPower ? placed / 2 : placed;
  const load: number = massPower ? mass + carried : total;
  let area: number = 0;
  let areaPower: number = 0;
  let invalid: [string, number, "m²", "positive"][] | undefined;
  let largest: number = 0;
  const overrun: IFinding | null = hold?.start !== undefined && hold.start >= 0 && hold.width >= 0 && hold.breadth > 0 &&
    hold.start > hold.breadth - hold.width
    ? createFinding(
        "AutoMoviePhysicsSheetMechanics.cellLength", "range", hold.start,
        "a clipped interval inside the breadth of the panel",
        `Start of the hold is ${hold.start} m and its width is ${hold.width} m on a breadth of ${hold.breadth} m.`,
        "Give the start and width of the line inside the panel.",
      )
    : null;
  const misplaced: IFinding | null = hold?.centre === undefined ||
    (hold.centre >= 0 && hold.centre <= hold.breadth && hold.start !== undefined && hold.width !== 0)
    ? null
    : createFinding(
        "AutoMoviePhysicsSheetMechanics.cellLength", "range", hold.centre,
        "a mass centre within the panel breadth for a clipped line of positive width",
        `The projection of the mass centre at ${hold.centre} m cannot be used with this interval.`,
        "Measure the centre and both ends from the same edge, or omit the centre if unknown.",
      );
  let valid: boolean = bend >= 0 && mass >= 0 && carried >= 0 && load > 0 && gravity > 0 && forms.length > 0 &&
    (hold === undefined || (hold.width >= 0 && hold.breadth > 0 &&
      (hold.start === undefined || hold.start >= 0) && (hold.depth === undefined || hold.depth > 0))) &&
    (accuracy === undefined ||
      (accuracy.traction >= 0 && accuracy.compliance >= 0 && accuracy.nodalError >= 0 &&
        (accuracy.tangentVariation === undefined || accuracy.tangentVariation >= 0)));
  for (let index: number = 0; index < forms.length; ++index) {
    const panel: number = forms[index]!.area;
    if (panel > 0) {
      if (!valid || bend === 0 || overrun || misplaced) continue;
      // An array has fewer than 2^32 panels. One rescaling therefore suffices.
      const sum: number = area + (areaPower ? panel / AREA_SCALE : panel);
      if (sum === Infinity && area < Infinity && panel < Infinity) {
        area = area / AREA_SCALE + panel / AREA_SCALE;
        areaPower = AREA_POWER;
      } else area = sum;
      largest = Math.max(largest, panel);
    } else {
      valid = false;
      invalid ??= [];
      invalid.push([`area of panel ${index}`, panel, "m²", "positive"]);
    }
  }
  const faults: IFinding[] | null = overrun || misplaced
    ? [...(overrun ? [overrun] : []), ...(misplaced ? [misplaced] : [])]
    : null;
  if (valid && faults) return { success: false, value: null, bendingLength: null, errors: faults };
  let value: number = 0;
  let bendingLength: number = 0;
  if (valid && bend > 0) {
    bendingLength = cantileverBendingLength(load, gravity, bend, area, areaPower - massPower);
    // If c overflows, half of the largest finite length is still safe.
    // A zero tangent variation leaves this as the only diameter limit.
    const half: number = Math.min(bendingLength, Number.MAX_VALUE) / 2;
    // An odd subnormal significand can round up on division by two.
    const cap: number = half < MIN_NORMAL && 2 * half > bendingLength ? half - Number.MIN_VALUE : half;
    if (accuracy !== undefined) {
      const breadth: number = hold?.breadth ?? Infinity;
      const diameter: number = boundedSheetCell(accuracy, largest, breadth, cap);
      if (diameter > 0)
        return { success: true, value: diameter, bendingLength: bendingLength < Infinity ? bendingLength : null };
      return {
        success: false, value: null, bendingLength: null,
        errors: [createFinding(
          "AutoMoviePhysicsSheetMechanics.cellLength", "undecided", accuracy.nodalError,
          "a positive triangle diameter within the remaining position allowance",
          `The nodal error bound of ${accuracy.nodalError} m and the surface bounds establish no positive representable diameter for an extent of ${Math.min(Math.sqrt(largest), breadth)} m.`,
          "Reduce the error at the vertices or supply tighter verified bounds on the motion.",
        )],
      };
    }
    // A planar panel spans at least the side of a square of its area. The sphere
    // estimate for the total area may overstate the diameter of a folded join.
    let extent: number = Math.max(Math.sqrt(largest), hold?.breadth ?? 0);
    let cell: number = (MISSES / FOLDS) * extent;
    // Up to three panels have total area below π times the largest.
    // A larger span can only increase the cell, so the cap may decide first.
    if (forms.length > 3 && cell < cap) {
      const sphere: number = Math.sqrt(area / Math.PI) * (areaPower ? SIDE_SCALE : 1);
      if (sphere > extent) {
        extent = forms.every((form): form is AutoMovieGeometrySheetMeshOperations.ISheetForm =>
          "origin" in form && "along" in form && "across" in form && "outline" in form)
          ? Math.max(extent, Math.min(sphere, AutoMovieGeometrySheetMeshOperations.sheetSpan(forms)))
          : sphere;
        cell = (MISSES / FOLDS) * extent;
      }
    }
    if (hold && cell < cap) {
      const share: number = Math.min(1, hold.width / hold.breadth);
      // Each root stays in range where a product of its terms may not.
      const across: number = (Math.sqrt(bend) * Math.sqrt(hold.breadth)) /
        (Math.sqrt(load) * Math.sqrt(gravity)) / (massPower ? Math.SQRT2 : 1);
      // The depth profile of a convex panel is concave. The triangle from
      // its peak to the two ends has at least half that peak as its mean.
      // Only distributed mass follows this profile.
      const factor: number = hold.depth !== undefined && share > 0 && mass > 0
        ? depthFactor(hold.breadth, hold.depth, area, areaPower)
        : 1;
      const peak: number = factor === 1 ? across : across / Math.sqrt(1 + (mass / load) * (factor - 1));
      let narrowest: number = peak;
      if (share < 1 || carried > 0) {
        const angle: number = loadAngle(forms);
        const around = (weight: number): number => radialLength(angle, bend, weight, gravity, massPower);
        if (share === 1) narrowest = Math.min(peak, around(carried));
        else {
          const point: number = around(load);
          narrowest = Math.min(peak, point);
          let strip: number = share === 0 ? 0 : Math.min(peak, across * Math.sqrt(share));
          if (strip > point && mass > 0 && hold.centre !== undefined && hold.start !== undefined) {
            // With |traction| <= p, the greatest moment about the middle
            // takes -p on one end and +p on the other. For total weight W
            // it is (p b² - W²/p)/4. Solve for the least p in units of W/b.
            const offset: number = Math.abs((hold.centre - hold.start) / hold.width - 0.5);
            if (offset > 0) {
              const twice: number = 2 * offset;
              const peakRatio: number = twice + AutoMovieGeometryMath.hypot(1, twice);
              strip = Math.min(strip, across * Math.sqrt(share / peakRatio));
            }
          }
          // Only a strip wider than the bend at a point can spread the load.
          const spreads: boolean = strip > narrowest && mass > 0;
          if (spreads || hold.centre !== undefined) {
            // A nonnegative concave profile is a sum of triangular tents.
            // A tent leaves the least area under the interval when its peak
            // is at the farther end of the panel. Integrate that linear slope.
            const inset: number = hold.start === undefined ? 0 :
              Math.min(hold.start, hold.breadth - hold.width - hold.start) / hold.breadth;
            const inside: number = Math.min(1, share * (share + 2 * inset));
            const outside: number = mass * (1 - inside) + carried;
            const lever: number = hold.centre === undefined ? 0 :
              endLever(hold, share, factor, inside, mass / load, outside / load);
            if (lever > (spreads ? outside / load : 1) * hold.width) {
              const ratio: number = hold.width / lever;
              const end: number = Math.min(point, ratio) >= MIN_NORMAL && Math.max(point, ratio) < Infinity
                ? point * ratio
                : radialLength(angle, bend, load, gravity, massPower, hold.width, lever);
              narrowest = Math.min(spreads ? strip : peak, end);
            } else if (spreads) narrowest = Math.min(strip, around(outside));
          }
        }
      }
      cell = Math.max(cell, Math.sqrt((MISSES / BENDS) * extent) * Math.sqrt(narrowest));
    }
    value = Math.min(cap, cell);
  }
  if (valid && bend === 0) return { success: true, value: 0, bendingLength: 0 };
  if (valid && value > 0 && value < Infinity)
    return {
      success: true, value, bendingLength: bendingLength < Infinity ? bendingLength : null,
      warnings: [createFinding(
        "AutoMoviePhysicsSheetMechanics.cellLength", "undecided", value,
        "a bound on displacement throughout the motion",
        `The grid spacing of ${value} m is an estimate at rest. Without motion bounds it cannot establish the 0.5% position limit across the sheet.`,
        "Supply peak traction, directional compliance and a nodal error bound for the motion to limit the laid triangle diameter.",
        "warning",
      )],
    };
  const measured: IAutoMovieStagingResult<number> = measureProperty(
    "AutoMoviePhysicsSheetMechanics.cellLength",
    [
      ["bend", bend, "N·m", "nonnegative"],
      ["mass", spread, "kg", "nonnegative"],
      ["carried", placed, "kg", "nonnegative"],
      // A negative part already has its finding.
      ...(mass >= 0 && carried >= 0
        ? [["total load", total, "kg", "positive"] as const]
        : []),
      ["gravity", gravity, "m/s²", "positive"],
      ...(forms.length === 0
        ? [["area of all panels", area, "m²", "positive"] as const]
        : invalid ?? []),
      ...(hold
        ? [
            ["width of the hold", hold.width, "m", "nonnegative"] as const,
            ["breadth along the hold", hold.breadth, "m", "positive"] as const,
            ...(hold.start === undefined ? [] : [["start of the hold", hold.start, "m", "nonnegative"] as const]),
            ...(hold.depth === undefined ? [] : [["depth across the hold", hold.depth, "m", "positive"] as const]),
          ]
        : []),
      ...(accuracy ? [
        ["peak traction", accuracy.traction, "N/m", "nonnegative"] as const,
        ["directional compliance", accuracy.compliance, "m/N", "nonnegative"] as const,
        ...(accuracy.tangentVariation === undefined ? [] :
          [["tangent variation", accuracy.tangentVariation, "1/m", "nonnegative"] as const]),
        ["nodal error", accuracy.nodalError, "m", "nonnegative"] as const,
      ] : []),
    ],
    () => value,
    bend === 0 ? "nonnegative" : "positive",
  );
  return faults && !measured.success
    ? { ...measured, bendingLength: null, errors: [...measured.errors, ...faults] }
    : { ...measured, bendingLength: null };
}

/**
 * Upper bound in metres on the larger equivalent end moment per newton.
 * Its force divided by the weight is this lever divided by the grip width.
 * The end forces sum to a nonnegative load, so the positive one dominates.
 */
function endLever(
  { start, centre, width, breadth, depth }: AutoMoviePhysicsSheetMechanics.IHold,
  share: number, factor: number, inside: number, spread: number, outside: number,
): number {
  if (start === undefined || centre === undefined) return 0;
  // The centroid of a concave strip lies in its middle third. A depth
  // limit also bounds the complementary moment, whose linear weight
  // is one outside and averages half inside.
  const direct: number = depth === undefined ? inside / 3 :
    Math.max(inside / 3, 1 - factor * (1 - share / 2));
  const along: number = centre - start;
  return Math.min(
    Math.max(along, width - along) - spread * direct * width,
    outside * Math.max(breadth - start, start + width),
  );
}

/** Upper estimate of peak depth relative to mean depth on a convex panel. */
function depthFactor(breadth: number, depth: number, area: number, areaPower: number): number {
  // The bounding rectangle can overflow or lose significant bits even when its ratio to area is small.
  const box: number = (areaPower ? breadth / AREA_SCALE : breadth) * depth;
  if (box >= MIN_NORMAL && box < Infinity) return Math.max(1, Math.min(2, box / area));
  const side: number = Math.sqrt(area) * (areaPower ? SIDE_SCALE : 1);
  const ratio: number = (Math.sqrt(breadth) / side) * Math.sqrt(depth);
  return Math.max(1, Math.min(2, ratio * ratio));
}

/** A concentrated load can reach any corner. Keep the rectangular estimate only where no corner is sharper. */
function loadAngle(forms: readonly AutoMoviePhysicsSheetMechanics.IPanel[]): number {
  let angle: number = Math.PI / 2;
  for (const { outline } of forms) {
    if (!outline) continue;
    const count: number = outline.length;
    for (let i: number = 0; i < count; ++i) {
      const at: IAutoMovieVector3 = outline[i]!;
      const before: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(outline[(i + count - 1) % count]!, at);
      const after: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(outline[(i + 1) % count]!, at);
      angle = Math.min(angle, AutoMovieGeometryVector3.angleBetween(before, after));
    }
  }
  return angle;
}

/** Metres to the point where the bend length equals the radius of the loaded sector. */
function radialLength(
  angle: number, bend: number, mass: number, gravity: number, massPower: number, width: number = 1, lever: number = 1,
): number {
  if (mass === 0) return Infinity;
  // The quotient and its product with the angle can lose range before gravity cancels the time units.
  const perMass: number = bend / mass;
  const scaled: number = angle * perMass;
  const point: number = scaled / gravity;
  const ratio: number = width / lever;
  if (massPower === 0 && Math.min(perMass, scaled) >= MIN_NORMAL && Math.max(perMass, scaled) < Infinity &&
      (width === lever || (Math.min(point, ratio) >= MIN_NORMAL && Math.max(point, ratio) < Infinity)))
    return point * ratio;
  if (Math.max(bend, mass, gravity, width, lever) === Infinity) return point * ratio;
  const a: IAutoMovieBinary64Dyadic = AutoMovieGeometryMath.decomposeFiniteBinary64(angle);
  const b: IAutoMovieBinary64Dyadic = AutoMovieGeometryMath.decomposeFiniteBinary64(bend);
  const m: IAutoMovieBinary64Dyadic = AutoMovieGeometryMath.decomposeFiniteBinary64(mass);
  const g: IAutoMovieBinary64Dyadic = AutoMovieGeometryMath.decomposeFiniteBinary64(gravity);
  const w: IAutoMovieBinary64Dyadic = AutoMovieGeometryMath.decomposeFiniteBinary64(width);
  const l: IAutoMovieBinary64Dyadic = AutoMovieGeometryMath.decomposeFiniteBinary64(lever);
  return AutoMovieGeometryBinary64Operations.roundDyadicQuotient(
    { significand: a.significand * b.significand * w.significand, exponent: a.exponent + b.exponent + w.exponent - massPower },
    { significand: m.significand * g.significand * l.significand, exponent: m.exponent + g.exponent + l.exponent },
  );
}

/** Scaling by one more than the maximum array length also scales each side by its square root. */
const AREA_POWER: number = 32;
const AREA_SCALE: number = AutoMovieGeometryMath.pow(2, AREA_POWER);
const SIDE_SCALE: number = Math.sqrt(AREA_SCALE);

/** The smallest normal binary64 number, 2 to the power of -1022. */
const MIN_NORMAL: number = 2.2250738585072014e-308;
