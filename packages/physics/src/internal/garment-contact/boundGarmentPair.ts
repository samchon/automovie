import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { AutoMoviePhysicsGarmentContact as Contact } from "../../garment/AutoMoviePhysicsGarmentContact";
import type { IndexedClothMoment } from "../soft-body-contact/IndexedClothMoment";
import { readIndexedClothPoint } from "../soft-body-contact/readIndexedClothPoint";
import type { IGarmentDistance } from "./IGarmentDistance";
import { garmentDistance } from "./garmentDistance";
import { separateGarmentPair } from "./separateGarmentPair";

const addScaled = AutoMovieGeometryVector3.addScaled;
const subtract = AutoMovieGeometryVector3.subtract;

/**
 * Interval inclusion as in Wang et al., A Large-scale Benchmark and an
 * Inclusion-based Algorithm for Continuous Collision Detection (2021).
 * Traverse left first. A sample can show contact, but only a separating
 * projection over the whole interval can discharge a candidate.
 */
export function boundGarmentPair(
  trial: Contact.ITrial,
  moment: IndexedClothMoment,
  a: readonly number[],
  b: readonly number[],
  clothFace: number,
  otherFace: number,
  self: boolean,
  guard: number,
  report: Contact.IReport,
): Contact.IReport {
  const ids: number[] = [...a, ...b];
  const p: Vector[] = ids.map((i: number): Vector =>
    readIndexedClothPoint(moment.position, i),
  );
  const v: Vector[] = ids.map((i: number, j: number): Vector =>
    subtract(readIndexedClothPoint(moment.predicted, i), p[j]!),
  );
  const stationary: boolean = v.every((u: Vector): boolean =>
    u.x === v[0]!.x && u.y === v[0]!.y && u.z === v[0]!.z);
  // A triangle point is a convex combination. The same barycentric point
  // on its chord triangle is within the largest local vertex bound.
  const deviation: number = extent(trial.cloth, a, 0) + (self
    ? extent(trial.cloth, b, 0)
    : extent(trial.wearer!, b, trial.cloth.start.length / 3));
  const clearance: number = self ? trial.selfClearance : trial.clearance;
  let intervals: number = 0;
  function sample(time: number): IGarmentDistance {
    const q: Vector[] = at(time);
    return garmentDistance(q.slice(0, 3), q.slice(3));
  }
  function witness(
    from: number, to: number, time: number, hit: IGarmentDistance, overlap: boolean,
  ): Contact.IWitness {
    return {
      kind: overlap ? "overlap" : "unresolved",
      pair: self ? "self" : "wearer",
      clothFace,
      otherFace,
      from,
      to,
      time,
      gap: hit.distance - clearance,
      edgeOn: hit.edgeOn,
      edge: hit.edge,
    };
  }
  function at(t: number): Vector[] {
    return p.map((x: Vector, i: number): Vector => addScaled(x, v[i]!, t));
  }
  const margin: number = clearance + deviation + guard;
  function visit(
    from: number, to: number, right: IGarmentDistance, unresolved?: Vector[],
  ): Contact.IWitness | null {
    ++intervals;
    const mid: number = (from + to) / 2;
    const points: Vector[] = unresolved ?? at(mid);
    if (
      unresolved === undefined &&
      separateGarmentPair(points, v, (to - from) / 2, margin)
    )
      return null;
    const hit: IGarmentDistance = garmentDistance(
      points.slice(0, 3),
      points.slice(3),
    );
    if (to - from <= trial.timeTolerance || intervals >= trial.budget ||
        !(mid > from && mid < to) || stationary) {
      if (hit.distance + deviation <= clearance)
        return witness(from, to, mid, hit, true);
      if (right.distance + (to === 1 ? 0 : deviation) <= clearance)
        return witness(from, to, to, right, true);
      return witness(from, to, mid, hit, false);
    }
    const left: Contact.IWitness | null = visit(from, mid, hit);
    if (left) return left;
    if (intervals >= trial.budget) return witness(mid, to, to, right, false);
    return visit(mid, to, right);
  }
  let finding: Contact.IWitness | null = null;
  // Try the full swept interval before either exact endpoint distance.
  // Reuse its midpoint if the projection cannot establish separation.
  const centre: Vector[] = stationary ? p : at(0.5);
  if (separateGarmentPair(centre, v, stationary ? 0 : 0.5, margin)) ++intervals;
  else {
    const initial: IGarmentDistance = sample(0);
    if (initial.distance <= clearance)
      finding = witness(0, 0, 0, initial, true);
    else if (stationary) {
      ++intervals;
      finding = witness(0, 1, 0, initial, false);
    } else finding = visit(0, 1, sample(1), centre);
  }
  const prior: Contact.IWitness | null = report.first;
  const first: Contact.IWitness | null = !prior || (finding && (finding.from < prior.from ||
    (finding.from === prior.from && finding.pair === prior.pair && finding.clothFace < prior.clothFace)))
    ? finding : prior;
  return {
    first,
    candidates: report.candidates + 1,
    intervals: report.intervals + intervals,
    unresolved: report.unresolved + (finding?.kind === "unresolved" ? 1 : 0),
  };
}

function extent(
  motion: Contact.IMotion,
  face: readonly number[],
  offset: number,
): number {
  const d = motion.vertexDeviations;
  return d === undefined
    ? motion.deviation
    : Math.max(
        d[face[0]! - offset]!,
        d[face[1]! - offset]!,
        d[face[2]! - offset]!,
      );
}
