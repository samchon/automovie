import {
  AutoMovieGeometryLooseSiteOperations,
  AutoMovieGeometryQuaternion,
} from "@automovie/geometry";

import { createFindingReport } from "../findings/createFindingReport";
import { FRAME } from "../influence/FRAME";
import { writeStillFrame } from "../influence/writeStillFrame";
import type { ILooseEnd } from "../loose-simulation/ILooseEnd";
import type { ILooseEndSite } from "../loose-simulation/ILooseEndSite";
import { createStillMove } from "../loose-simulation/createStillMove";
import { gripEnd } from "../loose-simulation/gripEnd";
import { loadEnd } from "../loose-simulation/loadEnd";
import { turnEndSite } from "../loose-simulation/turnEndSite";

type Shape = "sheet" | "volume" | "cord";

/** A 20 mm neighbourhood of one point in a sheet, a solid or an open cord. */
function matterOf(shape: Shape): AutoMovieGeometryLooseSiteOperations.ILooseMatter {
  const common = { id: shape, fixed: [], material: "cloth", density: 1, damping: 0 };
  const r: number = 0.02;
  if (shape === "cord")
    return {
      ...common, type: shape, radius: 0.004, closed: false, stretch: null, bend: 0, twist: 0,
      rest: Float64Array.of(-r, 0, 0, 0, 0, 0, r, 0, 0),
    };
  if (shape === "sheet")
    return {
      ...common, type: shape, thickness: 0.001, stretch: null, shear: null, bend: 0,
      rest: Float64Array.of(0, 0, 0, r, 0, 0, 0, r, 0, -r, 0, 0, 0, -r, 0),
      triangles: Uint32Array.of(0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 1),
    };
  return {
    ...common, type: shape, stiffness: 1, contraction: 0,
    rest: Float64Array.of(0, 0, 0, r, 0, 0, 0, r, 0, 0, 0, r),
    tetrahedra: Uint32Array.of(0, 1, 2, 3),
  };
}

/**
 * Exercise placement, the derivative of every axis, the grip that consumes
 * those derivatives and the cord load that consumes only the root columns.
 * The benchmark injects this fixture into both revisions of the same bundle.
 */
export function looseTrials(shape: Shape, counting: boolean) {
  const matter: AutoMovieGeometryLooseSiteOperations.ILooseMatter = matterOf(shape);
  const index: number = shape === "cord" ? 1 : 0;
  const count: number = matter.rest.length / 3;
  const carried = [{ index, weight: 1 }];
  const blocks = [{ points: count }];
  const root = { rotation: AutoMovieGeometryQuaternion.identity(), angular: { x: 1, y: 2, z: -1 } };
  const speeds: Float64Array = Float64Array.from(
    { length: matter.rest.length },
    (_, j: number): number => ((j % 5) - 2) / 8,
  );
  const places: Float64Array[] = Array.from({ length: 64 }, (_, i: number): Float64Array => {
    const result: Float64Array = matter.rest.slice();
    result[4] += 0.003 * (1 + i / 64);
    result[8] -= 0.002 * (1 - i / 64);
    return result;
  });
  const distance: number = 0.001;
  const push: Parameters<typeof loadEnd>[2] = {
    statement: 1, point: [0, 0.1, 0], force: [0, 0, 2], moment: [0.4, 1, -1],
  };
  const stage = { matter, carried, blocks, places, speeds, root, distance, push };
  function prepare() {
    const [raw] = AutoMovieGeometryLooseSiteOperations.followLooseSite(matter, carried, blocks);
    if (!raw || raw.points.length !== count)
      throw new Error("The loose site must include the entire neighbourhood.");
    const reads = { rest: 0, weights: 0 };
    const site: AutoMovieGeometryLooseSiteOperations.ILooseSite = counting ? {
      ...raw,
      get rest(): Float64Array {
        ++reads.rest;
        return raw.rest;
      },
      get weights(): Float64Array {
        ++reads.weights;
        return raw.weights;
      },
    } : raw;

    const frame = new Float64Array(FRAME);
    writeStillFrame({ position: { x: 0, y: 0, z: 0 }, rotation: root.rotation }, frame, 0);
    const movers = [{ body: 0, link: 0, move: createStillMove(frame, 0) }];
    const one = { movers, rigids: [], shifts: [], report: createFindingReport("loose"), distance };
    const free = { rigid: -1, shift: -1, own: null };
    const own: ILooseEndSite = {
      statement: 1, site, points: [...site.points], offset: null, root: { ...free, mover: 0 },
    };
    const end: ILooseEnd = {
      ...free, mover: -1, index: 0, points: [index], weights: [1], site: own,
    };
    const system = { points: [...site.points], rigids: [] };
    const states = new Float64Array(0);
    return {
      site: raw,
      reads,
      findings: one.report.findings,
      place: (i: number) => AutoMovieGeometryLooseSiteOperations.placeLooseSite(site, places[i]!, speeds, root),
      turn: (i: number) => turnEndSite(one, own, places[i]!, states, 0),
      grip: (i: number) => gripEnd(one, system, end, 1, push.point, places[i]!, states, 0),
      load: (i: number) => loadEnd(one, end, push, places[i]!, states, 0),
    };
  }
  return { stage, prepare };
}
