import {
  AutoMovieGeometryMath,
  AutoMovieGeometryResultOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieGarmentFabric,
  IAutoMovieGeometryError,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMoviePhysicsGarmentFabric as Fabric } from "../../garment/AutoMoviePhysicsGarmentFabric";
import type { IFabricBend } from "./IFabricBend";
import type { IFabricCurvature } from "./IFabricCurvature";
import type { IFabricElement } from "./IFabricElement";
import type { IFabricStrainLimit } from "./IFabricStrainLimit";
import { holdFabricStrain } from "./holdFabricStrain";
import { measurePackedAreas } from "./measurePackedAreas";
import { packingPenalty } from "./packingPenalty";
import { prepareFabricTangent } from "./prepareFabricTangent";
import { strainPenalty } from "./strainPenalty";
import { yarnStress } from "./yarnStress";

const overflowsBinary64 = AutoMovieGeometryMath.overflowsBinary64;
const refuseGeometry = AutoMovieGeometryResultOperations.refuseGeometry;

/**
 * St Venant-Kirchhoff energy with independent warp, weft and shear moduli.
 * Differentiate through C = FᵀF, as in Mueller et al., Strain Based
 * Dynamics (2014), to recover the external force holding each vertex. That energy is
 * finite for a face without area, so a face resists below its packed area.
 */
export function prepareFabricPotential(
  fabric: IAutoMovieGarmentFabric,
  count: number,
  elements: readonly IFabricElement[],
  bends: readonly IFabricBend[],
  curvature: readonly IFabricCurvature[][],
  boundary: readonly boolean[],
  observation?: { normals: readonly IAutoMovieVector3[]; metrics: Fabric.IMetric[] },
  limit?: IFabricStrainLimit,
): Fabric.IPotential {
  const stress = new Float64Array(7);
  const packed: Float64Array = measurePackedAreas(fabric.thickness, elements);
  const angles: Float64Array = new Float64Array(bends.length);
  const moments: Float64Array = new Float64Array(bends.length);
  const scratch: Float64Array = new Float64Array(12);
  const resolution: Float64Array = new Float64Array(count).fill(Infinity);
  /** What the stretch limit has given each face so far. */
  const loads: Float64Array = new Float64Array(3 * elements.length);
  let tangent: Fabric.IPotential["tangent"] | undefined;
  let preconditioner: Fabric.IPotential["tangent"] | undefined;
  let totalArea: number = 0;
  for (let i: number = 0; i < elements.length; ++i)
    totalArea += elements[i]!.area;
  const meanArea: number = elements.length > 0
    ? totalArea / elements.length
    : 0;
  const useSparsePreconditioner: boolean =
    count >= 256 &&
    fabric.bending > 0 &&
    meanArea > 0 &&
    fabric.bending <= 1e-4 * Math.max(fabric.warp, fabric.weft) * meanArea;
  for (const { vertices, stretching } of elements)
    for (const v of vertices)
      resolution[v] =
        Math.min(resolution[v]!, stretching * Math.max(fabric.warp, fabric.weft) * READ * READ / 2);
  return {
    resolution,
    loose: limit ? Math.sqrt(limit.start) - 1 : 0,
    stretch: limit ? Math.sqrt(limit.end) - 1 : Infinity,
    evaluate,
    tangent: (xyz, block): void =>
      (tangent ??= prepareFabricTangent(fabric, elements, bends, curvature, limit, loads))(xyz, block),
    ...(useSparsePreconditioner
      ? {
          preconditioner: (xyz, block): void =>
            (preconditioner ??= prepareFabricTangent(fabric, elements, bends, curvature, limit, loads, true))(xyz, block),
        }
      : {}),
    energy: (xyz: Float64Array): Fabric.Result<Fabric.IEnergy> => evaluate(xyz),
    tension: (xyz): Float64Array => {
      const strains: Float64Array = new Float64Array(elements.length);
      visitMetrics(xyz, (i, uu, vv, uv) => {
        const half: number = (uu - vv) / 2;
        strains[i] = Math.max(0, Math.sqrt((uu + vv) / 2 + Math.sqrt(half * half + uv * uv)) - 1);
      });
      return strains;
    },
    hold: (xyz): void => {
      if (limit)
        visitMetrics(xyz, (i, uu, vv, uv) => holdFabricStrain(limit, uu, vv, uv, loads, i));
    },
  };

  /** Visit the entries of C = FᵀF of every face. */
  function visitMetrics(
    xyz: Float64Array,
    visit: (face: number, uu: number, vv: number, uv: number) => void,
  ): void {
    for (let i: number = 0; i < elements.length; ++i) {
      const { vertices, warp, weft } = elements[i]!;
      let uu: number = 0;
      let vv: number = 0;
      let uv: number = 0;
      for (let k: number = 0; k < 3; ++k) {
        const origin: number = xyz[3 * vertices[0] + k]!;
        const x: number = xyz[3 * vertices[1] + k]! - origin;
        const y: number = xyz[3 * vertices[2] + k]! - origin;
        const u: number = warp[0] * x + warp[1] * y;
        const v: number = weft[0] * x + weft[1] * y;
        uu += u * u;
        vv += v * v;
        uv += u * v;
      }
      visit(i, uu, vv, uv);
    }
  }

  function evaluate(
    xyz: Float64Array,
    gradient?: Float64Array,
  ): Fabric.Result<Fabric.IEnergy> {
    const alias: boolean = !!gradient && xyz.buffer === gradient.buffer &&
      xyz.byteOffset < gradient.byteOffset + gradient.byteLength &&
      gradient.byteOffset < xyz.byteOffset + xyz.byteLength;
    if (
      xyz.length !== 3 * count ||
      (gradient &&
      gradient.length !== xyz.length) ||
      alias
    )
      return refuseGeometry("measurement", "Expected separate position and gradient triples for every particle");
    const errors: IAutoMovieGeometryError[] = [];
    gradient?.fill(0);
    let membrane: number = 0;
    for (let i: number = 0; i < elements.length; ++i) {
      const { vertices, stretching: area, warp, weft } = elements[i]!;
      const a: number = vertices[0] * 3;
      const b: number = vertices[1] * 3;
      const c: number = vertices[2] * 3;
      const x: number = xyz[b]! - xyz[a]!;
      const y: number = xyz[b + 1]! - xyz[a + 1]!;
      const z: number = xyz[b + 2]! - xyz[a + 2]!;
      const dx: number = xyz[c]! - xyz[a]!;
      const dy: number = xyz[c + 1]! - xyz[a + 1]!;
      const dz: number = xyz[c + 2]! - xyz[a + 2]!;
      const ux: number = warp[0] * x + warp[1] * dx;
      const uy: number = warp[0] * y + warp[1] * dy;
      const uz: number = warp[0] * z + warp[1] * dz;
      const vx: number = weft[0] * x + weft[1] * dx;
      const vy: number = weft[0] * y + weft[1] * dy;
      const vz: number = weft[0] * z + weft[1] * dz;
      const nx: number = uy * vz - uz * vy;
      const ny: number = uz * vx - ux * vz;
      const nz: number = ux * vy - uy * vx;
      const normal = observation?.normals[i];
      const square: number = nx * nx + ny * ny + nz * nz;
      const oriented: number = normal
        ? nx * normal.x + ny * normal.y + nz * normal.z
        : square;
      if (
        oriented <= 0 ||
        overflowsBinary64(oriented) ||
        square <= 0 ||
        overflowsBinary64(square)
      ) {
        errors.push(...refuseGeometry("measurement", "Collapsed or inverted fabric element", {
          path: `faces[${i}]`, value: oriented,
        }).errors);
        continue;
      }
      const uu: number = ux * ux + uy * uy + uz * uz;
      const vv: number = vx * vx + vy * vy + vz * vz;
      const shear: number = ux * vx + uy * vy + uz * vz;
      if (observation) {
        const areaRatio: number = Math.sqrt(square);
        observation.metrics.push({
          warp: Math.sqrt(uu),
          weft: Math.sqrt(vv),
          shear: Math.atan2(shear, areaRatio),
          areaRatio,
        });
      }
      let s: number = yarnStress(fabric.warp, uu);
      let t: number = yarnStress(fabric.weft, vv);
      let g: number = fabric.shear * shear;
      membrane += area * ((uu - 1) * s / 2 + (vv - 1) * t / 2 + shear * g) / 2;
      if (square < packed[i]! * packed[i]!) {
        membrane +=
          area * packingPenalty(packed[i]!, Math.max(fabric.warp, fabric.weft), square, stress);
        s += stress[0]! * vv;
        t += stress[0]! * uu;
        g -= stress[0]! * shear;
      }
      if (limit) {
        const extra = strainPenalty(
          limit,
          uu + loads[3 * i]!,
          vv + loads[3 * i + 1]!,
          shear + loads[3 * i + 2]!,
          stress,
        );
        if (extra > 0) {
          membrane += area * extra;
          s += stress[0]!;
          t += stress[1]!;
          g += stress[2]!;
        }
      }
      if (!gradient) continue;
      for (let k: number = 0; k < 2; ++k) {
        const j: number = vertices[k + 1]! * 3;
        const u: number = area * (warp[k]! * s + weft[k]! * g);
        const v: number = area * (warp[k]! * g + weft[k]! * t);
        const fx: number = u * ux + v * vx;
        const fy: number = u * uy + v * vy;
        const fz: number = u * uz + v * vz;
        gradient[j]! += fx;
        gradient[j + 1]! += fy;
        gradient[j + 2]! += fz;
        gradient[a]! -= fx;
        gradient[a + 1]! -= fy;
        gradient[a + 2]! -= fz;
      }
    }
    if (errors.length) return { success: false, errors, value: null };
    let bending: number = 0;
    // Zero Poisson coupling, as for the membrane. Integrate the squared
    // Frobenius norm, then differentiate the same quadratic form. Each
    // hinge receives the contributions of both incident triangles. A fold
    // bends from its rest angle, theta - theta_bar in libuipc 60ff5bae
    // (Apache-2.0), finite_element/constitutions/discrete_shell_bending_function.h.
    for (let j: number = 0; j < bends.length; ++j)
      angles[j] = bends[j]!.angle(xyz);
    if (gradient) moments.fill(0);
    let boundaryBending: number = 0;
    for (let i: number = 0; i < curvature.length; ++i) {
      const weights: readonly IFabricCurvature[] = curvature[i]!;
      const stiffness: number = fabric.bending * elements[i]!.folding;
      let a: number = 0;
      let b: number = 0;
      let c: number = 0;
      for (let w: number = 0; w < weights.length; ++w) {
        const weight: IFabricCurvature = weights[w]!;
        const angle: number = angles[weight.bend]! - bends[weight.bend]!.rest;
        a += weight.xx * angle;
        b += weight.xy * angle;
        c += weight.yy * angle;
      }
      const energy: number = stiffness * (a * a + 2 * b * b + c * c) / 2;
      bending += energy;
      if (boundary[i]) boundaryBending += energy;
      if (!gradient) continue;
      for (let w: number = 0; w < weights.length; ++w) {
        const weight: IFabricCurvature = weights[w]!;
        moments[weight.bend]! +=
          stiffness * (weight.xx * a +
          2 * weight.xy * b +
          weight.yy * c);
      }
    }
    for (let j: number = 0; j < bends.length; ++j) {
      const bend: IFabricBend = bends[j]!;
      const angle: number = angles[j]!;
      const validAngle: boolean = Math.abs(angle) < Math.PI &&
        !overflowsBinary64(angle);
      if (!gradient && validAngle) continue;
      const derivative: ArrayLike<number> | null = gradient
        ? bend.gradient(xyz, scratch)
        : null;
      if (!gradient || !derivative || !validAngle) {
        errors.push(
          ...refuseGeometry("measurement", "Unresolved fabric hinge", { value: bend.vertices }).errors,
        );
        continue;
      }
      const moment: number = moments[j]!;
      const bendVerts = bend.vertices;
      for (let i: number = 0; i < bendVerts.length; ++i) {
        const v3: number = 3 * bendVerts[i]!;
        const d3: number = 3 * i;
        gradient[v3]! += moment * derivative[d3]!;
        gradient[v3 + 1]! += moment * derivative[d3 + 1]!;
        gradient[v3 + 2]! += moment * derivative[d3 + 2]!;
      }
    }
    if (errors.length) return { success: false, errors, value: null };
    let unrepresentable: boolean = overflowsBinary64(membrane + bending);
    if (!unrepresentable && gradient) {
      for (let i: number = 0; i < gradient.length; ++i) {
        if (overflowsBinary64(gradient[i]!)) {
          unrepresentable = true;
          break;
        }
      }
    }
    if (unrepresentable)
      return refuseGeometry("measurement", "Unrepresentable fabric energy or reaction");
    return { success: true, value: { membrane, bending, boundaryBending } };
  }
}

/** Yarn strain that a solve has to tell apart, one percent as stretch limits are written. */
const READ: number = 0.01;
