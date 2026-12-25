import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { ITightInclusionTolerances } from "./ITightInclusionTolerances";

/**
 * Scale-normalized infinity-norm tolerances for Tight-Inclusion interval CCD.
 *
 * Adapted from Continuous-Collision-Detection/Tight-Inclusion@6f84001a79
 * `src/tight_inclusion/ccd.cpp:36-135` (MIT License).
 *
 * @reference [Tight-Inclusion](https://github.com/Continuous-Collision-Detection/Tight-Inclusion):
 * the tolerances of its interval search
 */
function linfDiff(a: Vector, b: Vector): number {
  const dx: number = Math.abs(b.x - a.x);
  const dy: number = Math.abs(b.y - a.y);
  const dz: number = Math.abs(b.z - a.z);
  return dx >= dy ? (dx >= dz ? dx : dz) : (dy >= dz ? dy : dz);
}

function maxLinf4(
  p1: Vector,
  p2: Vector,
  p3: Vector,
  p4: Vector,
  p1e: Vector,
  p2e: Vector,
  p3e: Vector,
  p4e: Vector,
): number {
  const d1: number = linfDiff(p1, p1e);
  const d2: number = linfDiff(p2, p2e);
  const d3: number = linfDiff(p3, p3e);
  const d4: number = linfDiff(p4, p4e);
  const a: number = d1 >= d2 ? d1 : d2;
  const b: number = d3 >= d4 ? d3 : d4;
  return a >= b ? a : b;
}

function sub(a: Vector, b: Vector): Vector {
  return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
}

function clampDiv(
  numerator: number,
  denominator: number,
  maxVal: number,
): number {
  if (denominator <= 0) return maxVal;
  const ratio: number = numerator / denominator;
  return ratio < maxVal ? ratio : maxVal;
}

function computeVertexFaceTolerances(
  v0: Vector,
  f00: Vector,
  f10: Vector,
  f20: Vector,
  v1: Vector,
  f01: Vector,
  f11: Vector,
  f21: Vector,
  distanceTolerance: number,
  maxTimeTolerance: number = 1,
  maxCoordTolerance: number = 1,
): ITightInclusionTolerances {
  const p000: Vector = sub(v0, f00);
  const p001: Vector = sub(v0, f20);
  const p011: Vector = {
    x: v0.x - (f10.x + f20.x - f00.x),
    y: v0.y - (f10.y + f20.y - f00.y),
    z: v0.z - (f10.z + f20.z - f00.z),
  };
  const p010: Vector = sub(v0, f10);

  const p100: Vector = sub(v1, f01);
  const p101: Vector = sub(v1, f21);
  const p111: Vector = {
    x: v1.x - (f11.x + f21.x - f01.x),
    y: v1.y - (f11.y + f21.y - f01.y),
    z: v1.z - (f11.z + f21.z - f01.z),
  };
  const p110: Vector = sub(v1, f11);

  const dl: number = 3 *
    maxLinf4(p000, p001, p011, p010, p100, p101, p111, p110);
  const edge0: number = 3 *
    maxLinf4(p000, p100, p101, p001, p010, p110, p111, p011);
  const edge1: number = 3 *
    maxLinf4(p000, p100, p110, p010, p001, p101, p111, p011);

  return {
    time: clampDiv(distanceTolerance, dl, maxTimeTolerance),
    u: clampDiv(distanceTolerance, edge0, maxCoordTolerance),
    v: clampDiv(distanceTolerance, edge1, maxCoordTolerance),
  };
}

function computeEdgeEdgeTolerances(
  ea00: Vector,
  ea10: Vector,
  eb00: Vector,
  eb10: Vector,
  ea01: Vector,
  ea11: Vector,
  eb01: Vector,
  eb11: Vector,
  distanceTolerance: number,
  maxTimeTolerance: number = 1,
  maxCoordTolerance: number = 1,
): ITightInclusionTolerances {
  const p000: Vector = sub(ea00, eb00);
  const p001: Vector = sub(ea00, eb10);
  const p010: Vector = sub(ea10, eb00);
  const p011: Vector = sub(ea10, eb10);

  const p100: Vector = sub(ea01, eb01);
  const p101: Vector = sub(ea01, eb11);
  const p110: Vector = sub(ea11, eb01);
  const p111: Vector = sub(ea11, eb11);

  const dl: number = 3 *
    maxLinf4(p000, p001, p011, p010, p100, p101, p111, p110);
  const edge0: number = 3 *
    maxLinf4(p000, p100, p101, p001, p010, p110, p111, p011);
  const edge1: number = 3 *
    maxLinf4(p000, p100, p110, p010, p001, p101, p111, p011);

  return {
    time: clampDiv(distanceTolerance, dl, maxTimeTolerance),
    u: clampDiv(distanceTolerance, edge0, maxCoordTolerance),
    v: clampDiv(distanceTolerance, edge1, maxCoordTolerance),
  };
}

/**
 * Scale-normalized vertex-face and edge-edge tolerances for Tight-Inclusion
 * interval CCD (`Continuous-Collision-Detection/Tight-Inclusion@6f84001a79`, MIT).
 *
 * @reference [Tight-Inclusion](https://github.com/Continuous-Collision-Detection/Tight-Inclusion):
 * the tolerances of its interval search
 */
export const tightInclusionTolerances = {
  vertexFace: computeVertexFaceTolerances,
  edgeEdge: computeEdgeEdgeTolerances,
} as const;
