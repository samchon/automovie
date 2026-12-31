import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieResult,
} from "@automovie/interface";
import type {
  IAutoMovieRecoveryChartAreaObservations,
  IAutoMovieRecoveryChartFit,
  IAutoMovieRecoveryChartPhysicalJet,
  IAutoMovieRecoveryError,
} from "../contracts";

import { refuseRecoveryAdmission } from "../operation-results/refuseRecoveryAdmission";
import { relocateRecoveryPath } from "../operation-results/relocateRecoveryPath";
import { RECOVERY_SETTINGS } from "../operation-settings/RECOVERY_SETTINGS";
import { settleRecoveryInput } from "../operation-settings/settleRecoveryInput";
import { createRecoveryChartPhysicalJet } from "./createRecoveryChartPhysicalJet";
import type { IRecoveryChartAreaPart } from "./IRecoveryChartAreaPart";
import { measureRecoveryChartCover } from "./measureRecoveryChartCover";
import { prepareRecoveryChartWindows } from "./prepareRecoveryChartWindows";

/**
 * Integrate physical-area weighted positions from affine source triangles
 * over a bounded, nonoverlapping unit-chart partition.
 *
 * @param retained Parts of earlier calls on the same source and gradient length. A
 *   triangle is not clipped or integrated again on a rectangle that stayed, and
 *   the parts of rectangles that left are dropped.
 */
export function collectRecoveryChartAreaObservations(
  input: IAutoMovieRecoveryChartAreaObservations.IInput,
  retained?: IRecoveryChartAreaPart.Retained,
): IAutoMovieResult<IAutoMovieRecoveryChartAreaObservations.IResult, IAutoMovieRecoveryError.IAdmission, IAutoMovieRecoveryChartAreaObservations.IResult | null> {
  return settleRecoveryInput(
    input,
    ["maxObservations", "physicalGradientLengthMm"],
    (settled) => collect(settled, retained),
    {
      maxObservations: RECOVERY_SETTINGS.maxObservationRows,
    },
  );
}

function collect(
  input: IAutoMovieRecoveryChartAreaObservations.IInput,
  retained: IRecoveryChartAreaPart.Retained | undefined,
):IAutoMovieResult<IAutoMovieRecoveryChartAreaObservations.IResult, IAutoMovieRecoveryError.IAdmission, IAutoMovieRecoveryChartAreaObservations.IResult | null> {
  const maxObservations: number = input.maxObservations ?? Infinity;
  if (input.parameters.length !== input.verticesMm.length)
    return refuseRecoveryAdmission("$input", { observations: input.parameters.length, vertices: input.verticesMm.length },
      "One chart parameter per source vertex.", "Aligned private observations are required",
      "Supply paired source positions and chart parameters.");
  for (const axis of ["u", "v"] as const) {
    const knots: readonly number[] = input[axis];
    if (
      knots.length < 2 ||
      knots[0] !== 0 ||
      knots.at(-1) !== 1 ||
      knots.some((x: number, i: number): boolean => i > 0 && x <= knots[i - 1]!)
    )
      return refuseRecoveryAdmission(`$input.${axis}`, knots,
        "Strictly increasing chart knots including zero and one.", "Increasing unit-chart tensor knots are required",
        "Order the original knot edges across the complete unit chart.");
  }
  const rectangles: readonly (readonly [number, number, number, number])[] =
    input.rectangles ??
    input.v
      .slice(0, -1)
      .flatMap((v: number, j: number): [number, number, number, number][] =>
        input.u
          .slice(0, -1)
          .map((u: number, i: number): [number, number, number, number] => [
            u,
            input.u[i + 1]!,
            v,
            input.v[j + 1]!,
          ]),
      );
  if (
    !rectangles.length ||
    rectangles.some(
      (r: readonly number[]): boolean =>
        r.length !== 4 ||
        0 > r[0]! ||
        r[0]! >= r[1]! ||
        r[1]! > 1 ||
        0 > r[2]! ||
        r[2]! >= r[3]! ||
        r[3]! > 1,
    )
  )
    return refuseRecoveryAdmission("$input.rectangles", rectangles,
      "Nonempty rectangles with positive widths inside the unit chart.", "Positive unit-chart rectangles are required",
      "Use positive ordered leaf bounds spanning the normalized chart.");
  const { left, right, fault } = measureRecoveryChartCover(rectangles);
  if (left !== 0 || right !== 1)
    return refuseRecoveryAdmission("$input.rectangles", { left, right },
      "A complete unit-square cover.", "Observation rectangles do not cover the unit square",
      "Supply a partition that reaches both chart edges.");
  const { overlap } = prepareRecoveryChartWindows(rectangles);
  if (fault) {
    const intervals = overlap(fault[0], fault[1], 0, 1)
        .map((index: number) => rectangles[index]!)
        .sort(
          (a: readonly number[], b: readonly number[]): number => a[2]! - b[2]!,
        );
    let previous: number = 0;
    for (const r of intervals) {
      if (r[2] !== previous)
        return refuseRecoveryAdmission("$input.rectangles", { u: fault, prior: previous, current: r[2] },
          "Contiguous, disjoint intervals within each chart stripe.", "Observation rectangles overlap or leave an open gap",
          "Correct the adjacent leaf bounds at the reported stripe.");
      previous = r[3]!;
    }
    if (previous !== 1)
      return refuseRecoveryAdmission("$input.rectangles", { u: fault, last: previous },
        "Coverage through the top chart edge in every stripe.", "Observation rectangles leave an uncovered stripe",
        "Add the missing normalized chart coverage.");
  }
  type Vertex = {
    uv: [number, number];
    point: Readonly<AutoMovieVector3Tuple>;
  };
  const nodes: readonly number[] = [
    0.025446043828620757, 0.12923440720030277, 0.2970774243113014, 0.5,
    0.7029225756886985, 0.8707655927996972, 0.9745539561713792,
  ];
  const weights: readonly number[] = [
    0.06474248308443485, 0.1398526957446383, 0.19091502525255946,
    0.2089795918367347, 0.19091502525255946, 0.1398526957446383,
    0.06474248308443485,
  ];
  function area(
    a: Readonly<AutoMovieVector3Tuple>,
    b: Readonly<AutoMovieVector3Tuple>,
    c: Readonly<AutoMovieVector3Tuple>,
  ): number {
    const x0: number = b[0] - a[0];
    const x1: number = b[1] - a[1];
    const x2: number = b[2] - a[2];
    const y0: number = c[0] - a[0];
    const y1: number = c[1] - a[1];
    const y2: number = c[2] - a[2];
    return (
      AutoMovieGeometryMath.hypot(
        x1 * y2 - x2 * y1,
        x2 * y0 - x0 * y2,
        x0 * y1 - x1 * y0,
      ) / 2
    );
  }
  function clip(
    polygon: Vertex[],
    axis: number,
    bound: number,
    greater: boolean,
  ): Vertex[] {
    const output: Vertex[] = [];
    for (let i: number = 0; i < polygon.length; i++) {
      const a: Vertex = polygon[i]!,
        b: Vertex = polygon[(i + 1) % polygon.length]!;
      const insideA: boolean = greater
        ? a.uv[axis]! >= bound
        : a.uv[axis]! <= bound,
        insideB: boolean = greater
          ? b.uv[axis]! >= bound
          : b.uv[axis]! <= bound;
      if (insideA) output.push(a);
      if (insideA !== insideB) {
        const t: number = (bound - a.uv[axis]!) / (b.uv[axis]! - a.uv[axis]!);
        const uv: [number, number] = [
          a.uv[0] + t * (b.uv[0] - a.uv[0]),
          a.uv[1] + t * (b.uv[1] - a.uv[1]),
        ];
        uv[axis] = bound;
        output.push({
          uv,
          point: [
            a.point[0]! + t * (b.point[0]! - a.point[0]!),
            a.point[1]! + t * (b.point[1]! - a.point[1]!),
            a.point[2]! + t * (b.point[2]! - a.point[2]!),
          ],
        });
      }
    }
    return output;
  }
  function within(
    value: number,
    triangle: readonly Vertex[],
    axis: 0 | 1 | 2,
  ): number {
    const a: number = triangle[0]!.point[axis],
      b: number = triangle[1]!.point[axis],
      c: number = triangle[2]!.point[axis];
    return Math.min(Math.max(a, b, c), Math.max(Math.min(a, b, c), value));
  }
  const observations: IAutoMovieRecoveryChartFit.IInput["observations"][number][] =
    [];
  let sourceAreaMm2: number = 0,
    integratedAreaMm2: number = 0,
    children: number = 0,
    maximumRelativeAreaDiscrepancy: number = 0;
  for (const [face, triangle] of input.triangles.entries()) {
    const source: Vertex[] = [];
    for (const [corner, id] of triangle.entries()) {
      if (!Number.isInteger(id) || id < 0 || id >= input.verticesMm.length)
        return retain(refuseRecoveryAdmission(`$input.triangles[${face}][${corner}]`, id,
          "An original source vertex address.", "Private source triangle address is invalid",
          "Use a triangle addressed into the supplied chart vertices."));
      const uv: readonly number[] = input.parameters[id]!,
        point: Readonly<AutoMovieVector3Tuple> = input.verticesMm[id]!;
      if (uv.length !== 2 || uv.some((x: number): boolean => x < 0 || x > 1))
        return retain(refuseRecoveryAdmission(`$input.parameters[${id}]`, uv,
          "One coordinate pair inside the unit chart.", "Unit-chart source observations are required",
          "Use the source vertex's registered normalized UV pair."));
      source.push({ uv: [uv[0]!, uv[1]!], point });
    }
    const determinant: number =
      (source[1]!.uv[0] - source[0]!.uv[0]) *
        (source[2]!.uv[1] - source[0]!.uv[1]) -
      (source[1]!.uv[1] - source[0]!.uv[1]) *
        (source[2]!.uv[0] - source[0]!.uv[0]);
    const sourceArea: number = area(
      source[0]!.point,
      source[1]!.point,
      source[2]!.point,
    );
    if (determinant <= 0 || sourceArea <= 0)
      return retain(refuseRecoveryAdmission(`$input.triangles[${face}]`, { determinant, areaMm2: sourceArea },
        "Positive UV orientation and physical area.", "Positive private UV and physical source triangles are required for area fitting",
        "Correct the source winding or remove the degenerate triangle."));
    sourceAreaMm2 += sourceArea;
    let retainedArea: number = 0,
      retainedChildren: number = 0;
    const s0u: number = source[0]!.uv[0];
    const s1u: number = source[1]!.uv[0];
    const s2u: number = source[2]!.uv[0];
    const s0v: number = source[0]!.uv[1];
    const s1v: number = source[1]!.uv[1];
    const s2v: number = source[2]!.uv[1];
    const minU: number = s0u < s1u
      ? s0u < s2u
        ? s0u
        : s2u
      : s1u < s2u
        ? s1u
        : s2u;
    const maxU: number = s0u > s1u
      ? s0u > s2u
        ? s0u
        : s2u
      : s1u > s2u
        ? s1u
        : s2u;
    const minV: number = s0v < s1v
      ? s0v < s2v
        ? s0v
        : s2v
      : s1v < s2v
        ? s1v
        : s2v;
    const maxV: number = s0v > s1v
      ? s0v > s2v
        ? s0v
        : s2v
      : s1v > s2v
        ? s1v
        : s2v;
    for (const patch of overlap(minU, maxU, minV, maxV)) {
      const [u0, u1, v0, v1] = rectangles[patch]!;
      const key: string = `${u0},${u1},${v0},${v1}`;
      const kept: IRecoveryChartAreaPart | undefined = retained?.get(key)?.get(face);
      if (kept !== undefined) {
        for (const child of kept) {
          if (observations.length + 49 > maxObservations)
            return exhausted(face, patch, retainedArea, sourceArea);
          for (const row of child.rows)
            observations.push(row.patch === patch ? row : { ...row, patch });
          children++;
          retainedChildren++;
          integratedAreaMm2 += child.areaMm2;
          retainedArea += child.areaMm2;
        }
        continue;
      }
      const part: IRecoveryChartAreaPart.IChild[] = [];
      const jet:ReturnType<typeof createRecoveryChartPhysicalJet> | undefined = input.physicalGradientLengthMm
        ? createRecoveryChartPhysicalJet({
            pointsMm: [source[0]!.point, source[1]!.point, source[2]!.point],
            parameters: [source[0]!.uv, source[1]!.uv, source[2]!.uv],
            bounds: [u0, u1, v0, v1],
            lengthMm: input.physicalGradientLengthMm,
          })
        : undefined;
      if (jet?.success === false)
        return retain({
          ...jet,
          errors: jet.errors.map((
            finding,
          ): IAutoMovieRecoveryError.IAdmission => ({
            ...finding,
            path: relocateRecoveryPath(finding.path, {
              "$input.lengthMm": "$input.physicalGradientLengthMm",
              "$input.bounds": `$input.rectangles[${patch}]`,
              "$input.pointsMm": `$input.triangles[${face}]`,
              "$input.parameters": `$input.triangles[${face}]`,
              $input: `$input.triangles[${face}]`,
            }),
            value: { patch, measured: finding.value },
          })),
        });
      const physicalJet: IAutoMovieRecoveryChartPhysicalJet.IResult | undefined = jet?.value;
      let polygon: Vertex[] = clip(source, 0, u0, true);
      polygon = clip(polygon, 0, u1, false);
      polygon = clip(polygon, 1, v0, true);
      polygon = clip(polygon, 1, v1, false);
      for (let k: number = 1; k + 1 < polygon.length; k++) {
        const a: Vertex = polygon[0]!,
          b: Vertex = polygon[k]!,
          c: Vertex = polygon[k + 1]!;
        const childArea: number = area(a.point, b.point, c.point);
        if (childArea === 0) continue;
        if (childArea <= 0)
          return retain(refuseRecoveryAdmission(
            `$input.triangles[${face}]`, { areaMm2: childArea, patch },
            "A representable positive clipped source area.",
            "Clipped observation area is not representable",
            "Use source triangle coordinates and a partition that retain physical area.",
          ));
        if (observations.length + 49 > maxObservations)
          return exhausted(face, patch, retainedArea, sourceArea);
        const previousRows: number = observations.length;
        const au: number = a.uv[0];
        const av: number = a.uv[1];
        const duB: number = b.uv[0] - au;
        const dvB: number = b.uv[1] - av;
        const duC: number = c.uv[0] - au;
        const dvC: number = c.uv[1] - av;
        const ap0: number = a.point[0];
        const ap1: number = a.point[1];
        const ap2: number = a.point[2];
        const dpB0: number = b.point[0] - ap0;
        const dpB1: number = b.point[1] - ap1;
        const dpB2: number = b.point[2] - ap2;
        const dpC0: number = c.point[0] - ap0;
        const dpC1: number = c.point[1] - ap1;
        const dpC2: number = c.point[2] - ap2;
        const uSpan: number = u1 - u0;
        const vSpan: number = v1 - v0;
        for (let r: number = 0; r < 7; r++) {
          const x: number = nodes[r]!;
          const wr: number = weights[r]!;
          for (let s: number = 0; s < 7; s++) {
            const y: number = nodes[s]!,
              beta: number = x * (1 - y),
              gamma: number = x * y;
            const uv0: number = au + beta * duB + gamma * duC;
            const uv1: number = av + beta * dvB + gamma * dvC;
            // A point of a triangle stays inside its bounds, also when rounded.
            const pointMm: Readonly<AutoMovieVector3Tuple> = [
              within(ap0 + beta * dpB0 + gamma * dpC0, source, 0),
              within(ap1 + beta * dpB1 + gamma * dpC1, source, 1),
              within(ap2 + beta * dpB2 + gamma * dpC2, source, 2),
            ];
            const weight: number = 2 * childArea * x * wr * weights[s]!;
            if (weight <= 0) {
              observations.length = previousRows;
              return retain(refuseRecoveryAdmission(
                `$input.triangles[${face}]`, { patch, areaMm2: childArea, weight },
                "Positive representable weights over one complete clipped quadrature batch.",
                "A positive source-area quadrature weight is not representable",
                "Use a physical scale and partition that preserve quadrature weights.",
              ));
            }
            observations.push({
              patch,
              u: Math.min(1, Math.max(0, (uv0 - u0) / uSpan)),
              v: Math.min(1, Math.max(0, (uv1 - v0) / vSpan)),
              pointMm,
              weight,
              physicalJet,
            });
          }
        }
        part.push({ areaMm2: childArea, rows: observations.slice(previousRows) });
        children++;
        retainedChildren++;
        integratedAreaMm2 += childArea;
        retainedArea += childArea;
      }
      // Only a part whose every child was integrated is kept.
      if (retained !== undefined) {
        let faces: Map<number, IRecoveryChartAreaPart> | undefined = retained.get(key);
        if (faces === undefined) retained.set(key, faces = new Map());
        faces.set(face, part);
      }
    }
    if (!retainedChildren)
      return retain(refuseRecoveryAdmission(`$input.triangles[${face}]`, { areaMm2: sourceArea, integratedMm2: retainedArea },
        "A positive source triangle retaining interior quadrature coverage.", "A positive source triangle lost all representable interior observations",
        "Use a better scaled chart partition for this source triangle."), 1);
    maximumRelativeAreaDiscrepancy = Math.max(
      maximumRelativeAreaDiscrepancy,
      Math.abs(retainedArea - sourceArea) / sourceArea,
    );
  }
  // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
  if (
    !observations.length ||
    sourceAreaMm2 === Infinity ||
    integratedAreaMm2 === Infinity
  )
    return refuseRecoveryAdmission("$input.triangles", { sourceAreaMm2, integratedAreaMm2 },
      "Positive representable source and integrated area.", "Positive source-area coverage is required",
      "Use a registered source chart whose physical areas fit the numerical range.");
  // A rectangle that left the partition takes its parts with it.
  if (retained !== undefined) {
    const present: Set<string> = new Set(rectangles.map((r) => r.join(",")));
    for (const key of retained.keys())
      if (!present.has(key)) retained.delete(key);
  }
  return { success: true, value: measured(maximumRelativeAreaDiscrepancy) };

  function exhausted(
    face: number,
    patch: number,
    retainedArea: number,
    sourceArea: number,
  ): IAutoMovieResult.IFailure<IAutoMovieRecoveryChartAreaObservations.IResult | null, IAutoMovieRecoveryError.IAdmission> {
    return retain(refuseRecoveryAdmission("$input.maxObservations", { required: observations.length + 49, limit: maxObservations, face, patch },
      "Capacity for the next complete quadrature batch.", "Private chart area-observation budget exhausted before fitting",
      "Increase the observation budget or use a smaller admitted chart partition."),
    Math.max(maximumRelativeAreaDiscrepancy, Math.abs(retainedArea - sourceArea) / sourceArea));
  }

  function measured(
    discrepancy: number,
  ): IAutoMovieRecoveryChartAreaObservations.IResult {
    return {
      observations,
      sourceAreaMm2,
      integratedAreaMm2,
      children,
      maximumRelativeAreaDiscrepancy: discrepancy,
    };
  }
  function retain(
    refusal: IAutoMovieResult.IFailure<null, IAutoMovieRecoveryError.IAdmission>,
    discrepancy: number = maximumRelativeAreaDiscrepancy,
  ): IAutoMovieResult.IFailure<IAutoMovieRecoveryChartAreaObservations.IResult | null, IAutoMovieRecoveryError.IAdmission> {
    return {
      ...refusal,
      value: observations.length === 0 ? null : measured(discrepancy),
    };
  }
}
