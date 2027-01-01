import {
  AutoMovieGeometryMath,
  AutoMovieGeometryMeshBuildingOperations,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
} from "@automovie/interface";
import type {
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryHull,
  IAutoMovieRecoveryHullInput,
  IAutoMovieRecoveryHullView,
  IAutoMovieRecoveryOptions,
  IAutoMovieRecoveryResult,
} from "../contracts";

import type { IRecoveryCancellation } from "../cancellation/IRecoveryCancellation";
import { pollRecoveryCancellation } from "../cancellation/pollRecoveryCancellation";
import { completeRecovery } from "../operation-results/completeRecovery";
import { recoveryAdmissionFinding } from "../operation-results/recoveryAdmissionFinding";
import { terminateRecovery } from "../operation-results/terminateRecovery";
import { settleRecoverySettings } from "../operation-settings/settleRecoverySettings";
import { prepareRecoveryHullBlock } from "./prepareRecoveryHullBlock";
import { readRecoveryCoverage } from "./readRecoveryCoverage";

/**
 * Carve the largest body that all silhouettes allow.
 *
 * A point belongs to the body when every view that sees it covers it by one half
 * or more. The points of a grid are tested, each cube of the grid that holds
 * both kinds is cut, and every vertex is moved along its grid edge to the edge
 * of the silhouette by halving. Any object and any camera are read in this one
 * way. An edge of the object between two grid points is cut off by less than one
 * spacing.
 *
 * A spacing without a meaning is taken as 1/64 of the longest side of the box,
 * a tolerance as 1/100 of the spacing and a sample cap as 2^21 points, which
 * hold a grid of 128 along each side. Each is named.
 *
 * @reference [Laurentini 1994](https://doi.org/10.1109/34.273735): the hull that silhouettes determine
 */
export function carveRecoveryHull(
  given: IAutoMovieRecoveryHullInput,
  options: IAutoMovieRecoveryOptions = {},
): IAutoMovieRecoveryResult<IAutoMovieRecoveryHull> {
  const operator: string = "silhouette-hull";
  const { minimumMm: low, maximumMm: high }: IAutoMovieRecoveryHullInput =
    given;
  const extent: number[] = high.map(
    (end: number, axis: number): number => end - low[axis]!,
  );
  const errors: IAutoMovieRecoveryError[] = [];
  function record(
    path: string,
    value: unknown,
    expected: string,
    reason: string,
  ): void {
    errors.push(
      recoveryAdmissionFinding(
        path,
        value,
        expected,
        reason,
        "Correct the named property, or read the result with this finding.",
      ),
    );
  }
  if (!extent.every((size: number): boolean => size > 0 && size < Infinity))
    record("$input.maximumMm", high, "A corner above the lower one on every axis.", "The box holds no space.");
  if (errors.length > 0)
    return { success: false, value: null, operator, type: "refused", errors };
  const spaced: IAutoMovieRecoveryHullInput = settleRecoverySettings(
    given,
    "$input",
    ["spacingMm", "maxSamples"],
    errors,
    {
      spacingMm: {
        above: 0,
        below: Infinity,
        assumed: Math.max(Number.MIN_VALUE, Math.max(...extent) / 64),
      },
      maxSamples: { least: 1, assumed: AutoMovieGeometryMath.pow(2, 21) },
    },
  );
  const input: IAutoMovieRecoveryHullInput = settleRecoverySettings(
    spaced,
    "$input",
    ["toleranceMm"],
    errors,
    { toleranceMm: { above: 0, assumed: Math.max(Number.MIN_VALUE, spaced.spacingMm / 100) } },
  );
  const views: IAutoMovieRecoveryHullView[] = input.views.filter(
    (view: IAutoMovieRecoveryHullView, index: number): boolean => {
      const usable: boolean =
        Number.isSafeInteger(view.width) && Number.isSafeInteger(view.height) &&
        view.width >= 1 &&
        view.height >= 1 &&
        view.coverage.length === view.width * view.height &&
        view.projection.length === 12 &&
        view.projection.every((value: number): boolean => Math.abs(value) < Infinity);
      if (!usable)
        record(
          `$input.views[${index}]`,
          { id: view.id, coverage: view.coverage.length, projection: view.projection.length },
          "One coverage for each pixel and twelve projection coefficients.",
          "The view is left out.",
        );
      return usable;
    },
  );
  if (views.length === 0) {
    record(
      "$input.views",
      input.views.length,
      "At least one silhouette.",
      "No view can be read.",
    );
    return { success: false, value: null, operator, type: "refused", errors };
  }

  // The outermost points lie half a step outside the box, so the body closes.
  function divide(step: number): number[] {
    return extent.map((size: number): number => Math.max(1, Math.ceil(size / step)));
  }
  function count(cells: readonly number[]): number {
    return cells.reduce((all: number, n: number): number => all * (n + 2), 1);
  }
  // One inner sample and two padding points per axis require at least 27.
  if (input.maxSamples < 27) {
    record("$input.maxSamples", input.maxSamples, "Room for one padded cell.",
      "The hull requires at least 27 samples.");
    return { success: false, value: null, operator, type: "refused", errors };
  }
  const longest: number = Math.max(...extent);
  let step: number = input.spacingMm;
  let cells: number[] = divide(step);
  let total: number = count(cells);
  while (total > input.maxSamples) {
    // Even the longest axis has at most budget / 9 - 2 inner points.
    // Recover a finite lower bound before taking a cube root of the excess.
    const wider: number = total === Infinity
      ? longest / (Math.floor(input.maxSamples / 9) - 2)
      : step * Math.max(1.01, AutoMovieGeometryMath.pow(total / input.maxSamples, 1 / 3));
    step = Math.min(longest, Math.max(AutoMovieGeometryMath.adjacentFloat64(step, true), wider));
    cells = divide(step);
    total = count(cells);
  }
  if (step > input.spacingMm)
    record(
      "$input.maxSamples",
      input.maxSamples,
      "Room for the points of the stated spacing.",
      `The spacing is widened to ${step} mm.`,
    );
  const spacing: AutoMovieVector3Tuple = [
    extent[0]! / cells[0]!,
    extent[1]! / cells[1]!,
    extent[2]! / cells[2]!,
  ];
  const [nx, ny, nz]: number[] = cells.map((n: number): number => n + 2);
  const low0: number = low[0];
  const low1: number = low[1];
  const low2: number = low[2];
  const high0: number = high[0];
  const high1: number = high[1];
  const high2: number = high[2];
  const sx: number = spacing[0];
  const sy: number = spacing[1];
  const sz: number = spacing[2];
  // Padding participates in the boundary search. Its extreme coordinates
  // bound every point placed on the grid, including the outer vertices.
  if (spacing.some((width: number, axis: number): boolean =>
    low[axis]! - 0.5 * width === -Infinity ||
    low[axis]! + (cells[axis]! + 0.5) * width === Infinity)) {
    record("$input.maximumMm", { low, high, spacing }, "Representable padded grid coordinates.",
      "The half-cell padding exceeds the coordinate range.");
    return { success: false, value: null, operator, type: "refused", errors };
  }
  // Precompute nominal diagonal cube edge lengths once from `spacing` and flag
  // any diagonal near a power-of-two multiple of `toleranceMm` so ambiguous
  // halving boundaries resolve from actual endpoint coordinates.
  const edgeLengths: Float64Array = Float64Array.of(
    0,
    sx,
    sy,
    AutoMovieGeometryMath.hypot(sx, sy),
    sz,
    AutoMovieGeometryMath.hypot(sx, sz),
    AutoMovieGeometryMath.hypot(sy, sz),
    AutoMovieGeometryMath.hypot(sx, sy, sz),
  );
  const coordScale: number = Math.max(
    Math.abs(low0),
    Math.abs(high0),
    Math.abs(low1),
    Math.abs(high1),
    Math.abs(low2),
    Math.abs(high2),
  );
  const edgeAmbiguous: Uint8Array = new Uint8Array(8);
  for (const mask of [3, 5, 6, 7]) {
    const nominal: number = edgeLengths[mask]!;
    const tol: number = input.toleranceMm;
    // Account for worst-case translated-grid cancellation error in (tx - fx, ty - fy, tz - fz).
    const errorMargin: number =
      32 * Number.EPSILON * Math.max(coordScale, nominal, tol);
    if (nominal <= tol) {
      if (tol - nominal <= errorMargin) edgeAmbiguous[mask] = 1;
    } else {
      let scaled: number = tol;
      while (scaled * 2 < nominal) scaled *= 2;
      if (
        Math.abs(nominal - scaled) <= errorMargin ||
        Math.abs(nominal - scaled * 2) <= errorMargin
      )
        edgeAmbiguous[mask] = 1;
    }
  }
  function place(i: number, j: number, k: number): AutoMovieVector3Tuple {
    return [
      low0 + (i - 0.5) * sx,
      low1 + (j - 0.5) * sy,
      low2 + (k - 0.5) * sz,
    ];
  }
  function holds(point: Readonly<AutoMovieVector3Tuple>): boolean {
    if (
      point[0] < low0 || point[0] > high0 ||
      point[1] < low1 || point[1] > high1 ||
      point[2] < low2 || point[2] > high2
    )
      return false;
    let seen: boolean = false;
    for (const view of views) {
      const coverage: number | null = readRecoveryCoverage(view, point);
      if (coverage === null) continue;
      if (coverage >= 0.5 && coverage <= 1) seen = true;
      else return false;
    }
    return seen;
  }
  const probe: AutoMovieVector3Tuple = [0, 0, 0];
  const cancellation: IRecoveryCancellation = {
    probe: options.cancelled,
    requested: false,
    callback: false,
  };
  const filled: Uint8Array = new Uint8Array(nx! * ny! * nz!);
  let bounded: boolean = true;
  const points: number = (nx! - 2) * (ny! - 2) * (nz! - 2);
  const blocks: ReturnType<typeof prepareRecoveryHullBlock>[] = views.some(
    (view: IAutoMovieRecoveryHullView): boolean => view.coverage.length <= points,
  )
    ? views.map((view: IAutoMovieRecoveryHullView) =>
        prepareRecoveryHullBlock(view, points),
      )
    : [];
  function touchesBox(
    left: number,
    right: number,
    top: number,
    bottom: number,
    k: number,
  ): boolean {
    return (
      left === 1 || top === 1 || k === 1 ||
      right === nx! - 2 || bottom === ny! - 2 || k === nz! - 2
    );
  }
  function carve(
    left: number,
    right: number,
    top: number,
    bottom: number,
    k: number,
  ): void {
    // Two extrema per row already cost two point projections. At the
    // last split, sample the remaining points directly.
    if (
      blocks.length > 0 &&
      (right - left + 1) * (bottom - top + 1) > 4
    ) {
      const from: AutoMovieVector3Tuple = place(left, top, k);
      const to: AutoMovieVector3Tuple = place(right, bottom, k);
      let seen: boolean = false;
      let mixed: boolean = false;
      for (const classify of blocks) {
        const vote = classify(from, to);
        if (vote === "outside") return;
        if (vote === "inside") seen = true;
        if (vote === "mixed") mixed = true;
      }
      if (!mixed) {
        if (!seen) return;
        for (let j: number = top; j <= bottom; ++j) {
          const row: number = nx! * (j + ny! * k);
          filled.fill(1, row + left, row + right + 1);
        }
        if (touchesBox(left, right, top, bottom, k)) bounded = false;
        return;
      }
      if (right - left >= bottom - top) {
        const middle: number = Math.floor((left + right) / 2);
        carve(left, middle, top, bottom, k);
        carve(middle + 1, right, top, bottom, k);
      } else {
        const middle: number = Math.floor((top + bottom) / 2);
        carve(left, right, top, middle, k);
        carve(left, right, middle + 1, bottom, k);
      }
      return;
    }
    const pz: number = low2 + (k - 0.5) * sz;
    probe[2] = pz;
    for (let j: number = top; j <= bottom; ++j) {
      probe[1] = low1 + (j - 0.5) * sy;
      const row: number = nx! * (j + ny! * k);
      for (let i: number = left; i <= right; ++i) {
        probe[0] = low0 + (i - 0.5) * sx;
        if (!holds(probe)) continue;
        filled[row + i] = 1;
        if (touchesBox(i, i, j, j, k)) bounded = false;
      }
    }
  }
  for (let k: number = 1; k < nz! - 1; ++k) {
    if (pollRecoveryCancellation(cancellation))
      return terminateRecovery(operator, "cancelled", ["Cancelled while carving"]);
    carve(1, nx! - 2, 1, ny! - 2, k);
    options.onProgress?.("silhouette-hull", k, nz! - 2);
  }

  const vertices: AutoMovieVector3Tuple[] = [];
  const triangles: [number, number, number][] = [];
  const known: Map<number, number> = new Map();
  /** The vertex between an inner and an outer corner of the cube at a point. */
  function vertex(
    i: number,
    j: number,
    k: number,
    edge: readonly [number, number],
  ): number {
    const [inner, outer]: readonly [number, number] = edge;
    const start: number = inner & outer;
    const at: number =
      i +
        (start &
        1) +
        nx! * (j +
        ((start >>
        1) &
        1) +
        ny! * (k +
        (start >>
        2)));
    const mask: number = inner ^ outer;
    const key: number = 8 * at + mask;
    const old: number | undefined = known.get(key);
    if (old !== undefined) return old;
    let fx: number = low0 + (i + (inner & 1) - 0.5) * sx;
    let fy: number = low1 + (j + ((inner >> 1) & 1) - 0.5) * sy;
    let fz: number = low2 + (k + (inner >> 2) - 0.5) * sz;
    let tx: number = low0 + (i + (outer & 1) - 0.5) * sx;
    let ty: number = low1 + (j + ((outer >> 1) & 1) - 0.5) * sy;
    let tz: number = low2 + (k + (outer >> 2) - 0.5) * sz;
    let mx: number = AutoMovieGeometryMath.midpoint(fx, tx);
    let my: number = AutoMovieGeometryMath.midpoint(fy, ty);
    let mz: number = AutoMovieGeometryMath.midpoint(fz, tz);
    const point: AutoMovieVector3Tuple = [mx, my, mz];
    let length: number =
      mask === 1
        ? Math.abs(tx - fx)
        : mask === 2
          ? Math.abs(ty - fy)
          : mask === 4
            ? Math.abs(tz - fz)
            : edgeAmbiguous[mask] === 1
              ? AutoMovieGeometryMath.hypot(tx - fx, ty - fy, tz - fz)
              : edgeLengths[mask]!;
    while (
      length > input.toleranceMm &&
      ((mx !== fx && mx !== tx) ||
        (my !== fy && my !== ty) ||
        (mz !== fz && mz !== tz))
    ) {
      if (holds(point)) {
        fx = mx;
        fy = my;
        fz = mz;
      } else {
        tx = mx;
        ty = my;
        tz = mz;
      }
      mx = AutoMovieGeometryMath.midpoint(fx, tx);
      my = AutoMovieGeometryMath.midpoint(fy, ty);
      mz = AutoMovieGeometryMath.midpoint(fz, tz);
      point[0] = mx;
      point[1] = my;
      point[2] = mz;
      length /= 2;
    }
    known.set(key, vertices.length);
    return vertices.push(point) - 1;
  }
  const inside: boolean[] = new Array<boolean>(8);
  for (let k: number = 0; k < nz! - 1; ++k) {
    if (pollRecoveryCancellation(cancellation))
      return terminateRecovery(operator, "cancelled", ["Cancelled while closing the surface"]);
    for (let j: number = 0; j < ny! - 1; ++j)
      for (let i: number = 0; i < nx! - 1; ++i) {
        const at: number = i + nx! * (j + ny! * k);
        let mask: number = 0;
        for (let bits: number = 0; bits < 8; ++bits)
          if (
            filled[at +
            (bits &
            1) +
            nx! * (((bits >>
            1) &
            1) +
            ny! * (bits >>
            2))] ===
            1
          )
            mask |= 1 << bits;
        if (mask === 0 || mask === 255) continue;
        for (let bit: number = 0; bit < 8; ++bit)
          inside[bit] = (mask & (1 << bit)) !== 0;
        AutoMovieGeometryMeshBuildingOperations.cutTetrahedralCell(
          inside,
          (a, b, c): void => {
            triangles.push([
              vertex(i, j, k, a),
              vertex(i, j, k, b),
              vertex(i, j, k, c),
            ]);
          },
        );
      }
  }
  if (triangles.length === 0)
    record("$input.views", views.length, "Silhouettes that share space.", "No tested point lies inside every silhouette.");
  else if (!bounded)
    record("$input.maximumMm", { low, high }, "A box that holds the whole object.", "The body reaches the side of the box and is cut there.");
  return completeRecovery(
    operator,
    "complete",
    { verticesMm: vertices, triangles, spacingMm: spacing },
    [],
    errors,
  );
}
