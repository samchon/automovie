import { AutoMovieGeometryResultOperations } from "@automovie/geometry";
import type {
  IAutoMovieGarmentSolver,
  IAutoMovieGeometryError,
  IAutoMovieRigLooseSheet,
} from "@automovie/interface";

import { createFindingReport } from "../findings/createFindingReport";
import type { ISheetRelaxing } from "../loose-simulation/ISheetRelaxing";
import { clampSheet } from "../loose-simulation/clampSheet";
import { createMesh } from "../loose-simulation/createMesh";
import { labelPieces } from "../loose-simulation/labelPieces";
import { listHeldCells } from "../loose-simulation/listHeldCells";
import { measurePair } from "../loose-simulation/measurePair";
import { prepareSheet } from "../loose-simulation/prepareSheet";
import { prepareSheetLayout } from "../loose-simulation/prepareSheetLayout";
import { prepareSheetRelaxing } from "../loose-simulation/prepareSheetRelaxing";
import { weighMatter } from "../loose-simulation/weighMatter";
import type { IGarmentFaceLimit } from "./IGarmentFaceLimit";
import type { IGarmentWall } from "./IGarmentWall";
import { measureGarmentStretch } from "./measureGarmentStretch";
import { readCarriedMatter } from "./readCarriedMatter";

/**
 * Prepare the flat sheet once. Each pose starts a new relaxation with no
 * velocity, contact force or factorization from an earlier pose.
 *
 * Held points have prescribed positions. The remaining places share the
 * same membrane, curvature and Coulomb equations as a sheet at rest, and
 * a triangle held by all corners clamps what lies beside it as it does there.
 */
export function prepareCarriedSheet(
  { fabric, panels, thickness, flat, thread, indices, held, ties }: Pick<
    IAutoMovieGarmentSolver.ICarried,
    "fabric" | "panels" | "thickness" | "flat" | "thread" | "indices" | "held" | "ties"
  >,
  rest: Float64Array,
  sides: Uint32Array,
  transport?: {
    readonly pairs: Uint32Array;
    readonly deformed: (positions: Float64Array, rows: readonly number[]) => boolean;
  },
): {
  readonly errors: readonly IAutoMovieGeometryError[];
  readonly begin: (
    carried: Float64Array,
    limits: readonly (IGarmentFaceLimit | null)[],
  ) => (places: Float64Array, walls: readonly IGarmentWall[]) => ISheetRelaxing.IDescent;
} {
  const declared: IAutoMovieRigLooseSheet = {
    type: "sheet", id: fabric.id, fixed: [], rest,
    triangles: Uint32Array.from(indices),
    flat: Float64Array.from(flat.flatMap(({ x, y }) => [x, y])),
    thread: thread?.slice(),
    ...readCarriedMatter(fabric, panels, thickness),
  };
  const mesh = createMesh(declared);
  const { count } = mesh;
  const report = createFindingReport("prepareCarrying");
  const free = prepareSheet(report, {
    index: 0, part: { body: 0, link: null, loose: 0 }, first: 0,
    count, declared, materials: [], mesh, rest, radius: fabric.thickness / 2,
  }, declared);
  // A stitch takes hold of a place alone, so a triangle that is only sewn on stays a free one.
  const places = new Array<boolean>(count).fill(false);
  for (const point of held) places[point] = true;
  const clamps = listHeldCells(free, places);
  const sheet = clamps ? clampSheet(free, clamps) : free;
  const errors = report.findings.flatMap(({ reason, value, expected, fix }) =>
    AutoMovieGeometryResultOperations.refuseGeometry("mesh", reason, { path: "cloth", value, expected, fix }).errors,
  );
  const masses = new Float64Array(count);
  const friction = new Float64Array(count);
  const weights = weighMatter(sheet);

  for (let f = 0; f < weights.length; ++f) {
    const run = sheet.fabrics[f]!;
    const share = weights[f]! / 3;
    for (let i = 3 * f; i < 3 * f + 3; ++i) {
      const p = mesh.cells[i]!;
      masses[p]! += share;
      friction[p]! += share * (run.friction ?? fabric.friction);
    }
  }
  for (let p = 0; p < count; ++p)
    if (masses[p]! > 0) friction[p]! /= masses[p]!;
  for (const point of held) masses[point] = 0;
  // Only a stitch or a shared particle can couple disconnected pieces.
  // Keep their time scales, factors and forces separate. Collision and
  // contact witnesses still refer to the original row and triangle order.
  const roots = labelPieces(sides, 2, count);
  const groups = new Map<number, {
    points: number[];
    faces: number[];
    folds: number[];
    links: number[];
    rows?: number[];
  }>();
  const local = new Uint32Array(count);
  for (const [p, root] of roots.entries()) {
    let group = groups.get(root);
    if (!group) groups.set(root, group = { points: [], faces: [], folds: [], links: [] });
    local[p] = group.points.length;
    group.points.push(p);
  }
  for (let f = 0; f < weights.length; ++f)
    groups.get(roots[mesh.cells[3 * f]!]!)!.faces.push(f);
  const turns = new Uint32Array(sheet.folds.length);
  for (const [i, { points }] of sheet.folds.entries()) {
    const group = groups.get(roots[points[0]]!)!;
    turns[i] = group.folds.length;
    group.folds.push(i);
  }
  for (const [i, [p]] of ties.entries()) groups.get(roots[p]!)!.links.push(i);
  // Edges, stitches and fold chords use the same rows and tolerance as
  // the complete garment. Each chord belongs to one connected piece.
  if (transport && groups.size > 1)
    for (let i = 0; i < transport.pairs.length; i += 2) {
      const group = groups.get(roots[transport.pairs[i]!]!)!;
      (group.rows ??= []).push(i / 2);
    }
  // Held positions are prescribed. A piece without a free mass has no
  // unknown coordinate even if one of its faces is stretched.
  const pieces = [...groups.values()].filter(({ points }) => points.some((p) => masses[p]! > 0)).map(({ points, faces, folds, links, rows }) => {
    const whole = points.length === count;
    const shape = whole ? sheet : {
      areas: Float64Array.from(faces, (f) => sheet.areas[f]!),
      slopes: Float64Array.from({ length: 6 * faces.length }, (_, k) =>
        sheet.slopes[6 * faces[Math.floor(k / 6)]! + k % 6]!),
      mesh: { cells: Uint32Array.from({ length: 3 * faces.length }, (_, k) =>
        local[mesh.cells[3 * faces[Math.floor(k / 3)]! + k % 3]!]!) },
      folds: folds.map((f) => {
        const { points: [a, b, c, d], angle } = sheet.folds[f]!;
        return { points: [local[a]!, local[b]!, local[c]!, local[d]!] as const, angle };
      }),
      curvatures: faces.map((f) => sheet.curvatures[f]!.map((entry) => ({
        ...entry, fold: turns[entry.fold]!,
      }))),
    };
    const fabrics = whole ? sheet.fabrics : faces.map((f) => sheet.fabrics[f]!);
    const nodes = Int32Array.from({ length: points.length }, (_, p) => p);
    const own = whole ? masses : Float64Array.from(points, (p) => masses[p]!);
    const levels = new Float64Array(4 * points.length);
    const speeds = new Float64Array(3 * points.length);
    const pairs = links.map((i) => [local[ties[i]![0]]!, local[ties[i]![1]]!] as const);
    const lengths = links.map((i) => measurePair(rest, ...ties[i]!));
    /** Both ends of each link at rest, one after the other. */
    const ways = links.map((i) => Float64Array.from(
      { length: 6 }, (_, k) => rest[3 * ties[i]![k < 3 ? 0 : 1] + (k % 3)]!,
    ));
    // A membrane wave crosses a square of this area in sqrt(mass / stiffness) seconds.
    let timeSquared = 0;
    for (const f of faces) {
      const run = sheet.fabrics[f]!;
      timeSquared += weights[f]! / Math.max(run.stretch!, run.across!);
    }
    // Rigid transport needs no solve. Once a piece deforms, only its layout survives between poses.
    let layout: ReturnType<typeof prepareSheetLayout> | undefined;
    function start(): ISheetRelaxing {
      layout ??= prepareSheetLayout(shape, fabrics, nodes, points.length, pairs);
      return prepareSheetRelaxing(layout, own, [0, 0, 0]);
    }
    return { points, faces, start, levels, speeds, pairs, lengths, ways, timeSquared, rows };
  });
  return { errors, begin };

  function begin(carried: Float64Array, limits: readonly (IGarmentFaceLimit | null)[]) {
    const steps = pieces.map((piece) => {
      const { rows, points } = piece;
      if (!transport || !rows) return open(piece, carried, limits);
      // Another piece may be the only one that deformed. A prescribed
      // pose needs neither a predictor nor a factorization. Once a free
      // point meets a wall, retain its contact history for this settling.
      let advance: ReturnType<typeof open> | undefined;
      return (places: Float64Array, walls: readonly IGarmentWall[]) => {
        if (!advance) {
          if (!transport.deformed(places, rows) &&
            !walls.some(({ on }) => points.some((p) => masses[p]! > 0 && on[p])))
            return undefined;
          advance = open(piece, carried, limits);
        }
        return advance(places, walls);
      };
    });
    return (places: Float64Array, walls: readonly IGarmentWall[]): ISheetRelaxing.IDescent => {
      let turns = 0;
      let accepted = false;
      let rejected = 0;
      let gain = 1;
      for (const step of steps) {
        const result = step(places, walls);
        if (!result) continue;
        turns = Math.max(turns, result.turns);
        accepted ||= result.accepted;
        rejected = Math.max(rejected, result.rejected ?? 0);
        gain = Math.min(gain, result.gain);
      }
      // Charge the geometric pass even where no free equation was needed.
      if (turns === 0) return { turns: 1, accepted: true, gain, rejected };
      return { turns, accepted, gain, rejected };
    };
  }

  function open(
    { points, faces, start, levels, speeds, pairs, lengths, ways, timeSquared }: (typeof pieces)[number],
    carried: Float64Array,
    limits: readonly (IGarmentFaceLimit | null)[],
  ) {
    // A prescribed compression can buckle. Its transverse geometric
    // stiffness is negative, E (1 - 1 / stretch). Keep the carrier as the
    // inertial predictor over that mode's time scale. Free expansion of a
    // compressed panel would erase the folds that the carrier just made.
    let inverse = 0;
    for (const f of faces) {
      const face = limits[f];
      if (!face || weights[f] === 0) continue;
      const { least } = measureGarmentStretch(carried, face);
      if (least >= 1) continue;
      const run = sheet.fabrics[f]!;
      const membrane = Math.max(run.stretch!, run.across!);
      const flexural = run.bend / sheet.areas[f]!;
      const pressure = least > 0 ? 1 / least - 1 : 1;
      inverse = Math.max(inverse, pressure * (membrane + flexural) / weights[f]!);
    }
    const seconds = Math.sqrt(timeSquared / (1 + inverse * timeSquared));
    const share = inverse * seconds;
    const solve = start();
    const previous = new Map<number, ISheetRelaxing.IGap>();
    // Each settling owns its copy. A second pose may use the same layout
    // while this one still has an unchanged piece beside a moving one.
    const reduced = points.length === count ? undefined : new Float64Array(3 * points.length);
    let resting: ISheetRelaxing.IDescent | undefined;
    return (all: Float64Array, walls: readonly IGarmentWall[]): ISheetRelaxing.IDescent => {
      const places = reduced ?? all;
      if (reduced)
        for (const [i, p] of points.entries())
          for (let k = 0; k < 3; ++k) {
            const value = all[3 * p + k]!;
            if (resting && !Object.is(reduced[3 * i + k], value)) resting = undefined;
            if (!resting) reduced[3 * i + k] = value;
          }
      const gaps: ISheetRelaxing.IGap[] = [];
      for (const [layer, { on, planes, gaps: distances }] of walls.entries())
        for (const [i, p] of points.entries()) {
          const key = layer * count + p;
          if (!on[p] || masses[p] === 0) {
            previous.delete(key);
            continue;
          }
          const last = previous.get(key);
          const push = last?.push ?? 0;
          const at = 4 * p;
          const gap: ISheetRelaxing.IGap = {
            nodes: [i], shares: [1], even: false, push,
            up: [planes[at]!, planes[at + 1]!, planes[at + 2]!],
            need: planes[at + 3]! + distances[p]!,
            ...(friction[p]! > 0 && { rub: {
              most: friction[p]! * push,
              pull: last?.rub?.pull ?? new Float64Array(3),
            } }),
          };
          previous.set(key, gap);
          gaps.push(gap);
        }
      for (const [i, [a, b]] of pairs.entries()) {
        const length = measurePair(places, a, b);
        // Coincident ends show no way apart. A positive length is still
        // unmet, so they part along the way in which they lie at rest.
        if (length === 0 && lengths[i] === 0) continue;
        const [from, size] = length === 0 ? [ways[i]!, lengths[i]!] : [places, length];
        const [p, q] = length === 0 ? [0, 1] : [a, b];
        const along = (k: number): number => (from[3 * p + k]! - from[3 * q + k]!) / size;
        gaps.push({
          nodes: [a, b], shares: [1, -1], even: true, push: 0,
          up: [along(0), along(1), along(2)], need: lengths[i]!,
        });
      }
      // Carrying fixes the predictor for this pose. A wall on a free
      // point wakes the piece even if no point has moved since the solve.
      if (resting && gaps.length === 0) return resting;
      solve.look(places, places);
      for (let k = 0; k < speeds.length; ++k)
        speeds[k] = share * (carried[3 * points[Math.floor(k / 3)]! + k % 3]! - places[k]!);
      solve.pace(speeds, seconds);
      const step = solve.descend(places, { levels, gaps });
      resting = reduced && pairs.length === 0 && step.balanced ? step : undefined;
      if (step.accepted) solve.press(places);
      if (reduced)
        for (const [i, p] of points.entries())
          for (let k = 0; k < 3; ++k) all[3 * p + k] = reduced[3 * i + k]!;
      return step;
    };
  }
}
