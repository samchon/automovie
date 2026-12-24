import type { IAutoMovieVector3 } from "@automovie/interface";

import { GARMENT_LANES } from "./GARMENT_LANES";
import type { GarmentPoint } from "./GarmentPoint";
import type { GarmentTubeSpot } from "./GarmentTubeSpot";
import type { IGarmentOutline } from "./IGarmentOutline";
import type { IGarmentTube } from "./IGarmentTube";
import type { IGarmentWrap } from "./IGarmentWrap";
import { laneGarmentOutline as laneOf } from "./laneGarmentOutline";
import { outlineGarmentSection as outline } from "./outlineGarmentSection";
import { prepareGarmentTube } from "./prepareGarmentTube";
import { runGarmentOutline as run } from "./runGarmentOutline";
import { spotGarmentOutline } from "./spotGarmentOutline";
import { standGarment } from "./standGarment";

/**
 * Roll the pieces of the trunk or an arm around its sections.
 *
 * A point of a piece goes along the outline of the body's section at its level, by its share of
 * the way from the middle to the side seam. The outline lies as far off the body as
 * the cloth is wider. The front and the back of the trunk bend to the middle of
 * the body's depth below the shoulder seam.
 *
 * @param rolls Whether a piece belongs to the cloth that is rolled.
 * @param meshes What it goes round, the body and the cloth already on it.
 * @returns The tube at the width of its cloth.
 * @reference Humanoit 0.2 (MIT), `src/clothing/pattern-fit.js`, `arrangement`.
 * @reference Humanoit 0.2 (MIT), `src/clothing/trousers.js`, `trouserLayout`: the
 *   radius `width * ease / pi`.
 */
export function rollGarmentPieces(
  wrap: IGarmentWrap,
  around: "trunk" | "leftArm" | "rightArm",
  rolls: (panel: string) => boolean,
  meshes: IGarmentWrap["meshes"] = wrap.meshes,
): { axis: IGarmentTube["axis"]; spot: GarmentTubeSpot } {
  const { topology, placements, joint, points, lanes, levels, lap } = wrap;
  const { flat, panels, indices } = topology;
  const arm: boolean = around !== "trunk";
  const quarter: number = GARMENT_LANES / 4;
  const sectors: Map<string, ISector> = new Map();
  const sector = (front: boolean, positive: boolean): ISector => {
    const key: string = `${front} ${positive}`;
    const made: ISector = sectors.get(key) ?? (arm
      ? { start: 0, way: front ? 1 : -1, sweep: 2 * quarter }
      : { start: front ? quarter : -quarter, way: front === positive ? -1 : 1, sweep: quarter });
    sectors.set(key, made);
    return made;
  };
  const stations: readonly (IStation | null)[] = flat.map(({ x, y }, i) => {
    const placement = placements[panels[i]!]!;
    if (placement.around !== around || !rolls(panels[i]!)) return null;
    const { pivot, translation } = placement;
    const front: boolean = translation.z > 0;
    if (arm)
      return { level: measureTop(translation) + pivot.y - y, aside: Math.abs(x - pivot.x), sector: sector(front, true) };
    const [aside, up] = standGarment(placement, x, y);
    return { level: up, aside: Math.abs(aside), sector: sector(front, aside >= 0) };
  });
  const own: readonly IStation[] = stations.filter((s) => s !== null);
  const low: number = own.reduce((a, s) => Math.min(a, s.level), Infinity);
  const high: number = own.reduce((a, s) => Math.max(a, s.level), -Infinity);
  const { closed, ridge } = readSeams();
  const tube: IGarmentTube = prepareGarmentTube({
    around,
    meshes,
    joint,
    from: low,
    to: high,
  });
  const count: number = tube.rows.length - 1;
  const step: number = (high - low) / count;
  const rowOf = (level: number): number => Math.max(
    0,
    Math.min(count, (level - low) / step),
  );

  // The widest cloth of each sector at each level.
  const all: readonly ISector[] = [...sectors.values()];
  const widths: Map<ISector, Float64Array> = new Map(
    all.map((one) => [one, new Float64Array(count + 1)]),
  );
  for (let f: number = 0; f < indices.length; ++f) {
    const a = stations[indices[f]!];
    const b = stations[indices[f % 3 === 2 ? f - 2 : f + 1]!];
    if (!a || !b) continue;
    const [lower, upper] = a.level < b.level ? [a, b] : [b, a];
    for (
      let i: number = Math.ceil(rowOf(lower.level));
      i <= rowOf(upper.level);
      ++i
    ) {
      const t: number = upper.level === lower.level
        ? 0
        : (low + i * step - lower.level) / (upper.level - lower.level);
      const row: Float64Array = widths.get(
        t < 0.5 ? lower.sector : upper.sector,
      )!;
      row[i] = Math.max(row[i]!, lower.aside + t * (upper.aside - lower.aside));
    }
  }
  // Each section moves out for its cloth. Above and below the seams that close the
  // cloth around the tube, take the nearest section that they close.
  const inside: number[] = tube.rows.flatMap(({ level }, i) =>
    level >= closed[0] && level <= closed[1] ? [i] : [],
  );
  const near: number[] = tube.rows.map((_, i) =>
    inside.reduce(
      (best, k) => Math.abs(k - i) < Math.abs(best - i) ? k : best,
      inside[0] ?? -1,
    ),
  );
  const room: number[] = near.map((k) => {
    if (k < 0) return OFFSET;
    const skin: IGarmentOutline = outline(tube.rows[k]!, 0);
    const slack: number = all.reduce(
      (sum, one) => sum + widths.get(one)![k]! - way(skin, one),
      0,
    );
    const turn: number = all.reduce((sum, one) => sum + one.sweep, 0);
    return Math.max(OFFSET, slack / (2 * Math.PI * turn / GARMENT_LANES));
  });
  const rings = tube.rows.map((row, i) => outline(row, room[i]!));
  // Of the cloth's width, the part that the outline is long.
  const scales: Map<ISector, number[]> = new Map(all.map((one) =>
    [one, near.map((k) => k < 0 ? 1 : way(rings[k]!, one) / widths.get(one)![k]!)]));

  for (const [i, station] of stations.entries()) {
    if (!station) continue;
    const { level, aside, sector: one } = station;
    const seam: number | undefined = ridge && read(ridge, aside);
    const at: number = rowOf(
      seam === undefined ? level : Math.min(level, seam - SHOULDER),
    );
    const row: number = Math.round(at);
    const ring: IGarmentOutline = rings[row]!;
    const target: number = run(ring, one.start) +
      one.way * Math.min(aside * scales.get(one)![row]!, way(ring, one));
    const lane: number = laneOf(ring, target);
    let point: GarmentPoint = spot(low + at * step, lane);
    if (seam !== undefined) {
      // Below the shoulder both faces reach the middle of the body's depth.
      const h: number = Math.max(0, Math.min(1, (seam - level) / SHOULDER));
      const facing: number = Math.sign(one.start);
      const signed: number = one.way * facing > 0 ? -aside : aside;
      const depth: number = middle(signed);
      const bent: number = depth + (point[2] - depth) * (1 - (1 - h) ** 2);
      const surface: number | null = face(
        Math.round(rowOf(level)),
        signed,
        facing,
      );
      point = [
        signed + (point[0] - signed) * h * h * (3 - 2 * h),
        level,
        surface === null ? bent : facing * Math.max(facing * bent, facing * surface + OFFSET),
      ];
    }
    points[i] =
      [point[0], point[1], point[2] + (arm ? 0 : lap(panels[i]!, flat[i]!.x, flat[i]!.y))];
    levels[i] = level;
    lanes[i] = lane;
  }
  return { axis: tube.axis, spot };

  function spot(level: number, lane: number): GarmentPoint {
    const at: number = rowOf(level);
    const k: number = Math.min(count - 1, Math.floor(at));
    const [a, b] = [
      spotGarmentOutline(rings[k]!, lane),
      spotGarmentOutline(rings[k + 1]!, lane),
    ];
    const u: number = a[0] + (at - k) * (b[0] - a[0]);
    const v: number = a[1] + (at - k) * (b[1] - a[1]);
    const { origin, side, front } = tube.axis(level);
    return [
      origin[0] + u * side[0] + v * front[0],
      origin[1] + u * side[1] + v * front[1],
      origin[2] + u * side[2] + v * front[2],
    ];
  }
  /** Depth of the body's outline on one face at a distance from the middle, or null beside it. */
  function face(i: number, aside: number, facing: number): number | null {
    const { corners } = outline(tube.rows[i]!, 0);
    let found: number | null = null;
    for (const [lane, p] of corners.entries()) {
      const q = corners[(lane + 1) % GARMENT_LANES]!;
      if (p[0] >= aside === q[0] >= aside) continue;
      const v: number = p[1] + (aside - p[0]) / (q[0] - p[0]) * (q[1] - p[1]);
      if (found === null || facing * v > facing * found) found = v;
    }
    return found;
  }
  /** Level along an arm of a place beside its shoulder joint. */
  function measureTop({ x, y }: IAutoMovieVector3): number {
    const name = around === "leftArm" ? "left" : "right";
    const [shoulder, elbow] = [
      joint(`${name}UpperArm`),
      joint(`${name}LowerArm`),
    ];
    const along: number[] = shoulder.map((v, k) => elbow[k]! - v);
    return ((x -
      shoulder[0]) * along[0]! +
      (y -
      shoulder[1]) * along[1]!) /
      Math.hypot(...along);
  }
  /** Depth of the body's middle under the shoulder line, from the neck out to a shoulder. */
  function middle(aside: number): number {
    const neck: GarmentPoint = joint("neck");
    const shoulder: GarmentPoint = joint(
      aside > 0 ? "leftUpperArm" : "rightUpperArm",
    );
    const t: number = Math.max(
      0,
      Math.min(1, Math.abs(aside) / Math.abs(shoulder[0])),
    );
    return neck[2] + t * (shoulder[2] - neck[2]);
  }
  /**
   * The levels at which a seam at the side closes the cloth around its tube, and
   * the level of the shoulder seam at each distance from the middle.
   */
  function readSeams(): { closed: [number, number]; ridge: [aside: number, level: number][] | undefined } {
    const closed: [number, number] = [Infinity, -Infinity];
    const ridge: [number, number][] = [];
    for (const { a, b } of topology.seams) {
      const own = a.map((draw) => stations[draw]).filter((s) => !!s);
      const other = stations[b[0]!];
      // A side seam and a shoulder seam join a front to a back. The seam on top of an
      // arm lies in its middle.
      if (!other || own.length < a.length || own.every((s) => s.aside < MIDDLE) ||
          (arm ? other.sector === own[0]!.sector : other.sector.start === own[0]!.sector.start)) continue;
      const [head, tail] = [own[0]!, own.at(-1)!];
      if (Math.abs(head.aside - tail.aside) > Math.abs(head.level - tail.level))
        ridge.push(...own.map((s): [number, number] => [s.aside, s.level]));
      else for (const s of own) {
        closed[0] = Math.min(closed[0], s.level);
        closed[1] = Math.max(closed[1], s.level);
      }
    }
    return {
      closed,
      ridge: ridge.length ? ridge.sort((p, q) => p[0] - q[0]) : undefined,
    };
  }
}
/** Metres between the body and the cloth that starts on it, the source's `fit.offset` and its 2 mm. */
const OFFSET: number = 0.005;
/** Metres below a shoulder seam over which the front and the back bend to meet, the source's 100 mm. */
const SHOULDER: number = 0.1;

/** Metres within which a seam lies in its piece's middle, the rounding of the cut. */
const MIDDLE: number = 1e-9;
/** Where a draw vertex lies on its tube. */
interface IStation {
  readonly level: number;
  /** Distance from the piece's middle, to a side on the trunk and down from the top of an arm. */
  readonly aside: number;
  readonly sector: ISector;
}

/** A quarter of the trunk's section, or half of an arm's. */
interface ISector {
  /** First lane, the way round, and the lanes to the side seam. */
  readonly start: number;
  readonly way: 1 | -1;
  readonly sweep: number;
}

/** Length of a sector's outline. */
function way(outline: IGarmentOutline, { start, way, sweep }: ISector): number {
  return way * (run(outline, start + way * sweep) - run(outline, start));
}

/** Value of a line of sorted points, level beyond its ends. */
function read(line: readonly (readonly [number, number])[], x: number): number {
  const next: number = line.findIndex((p) => p[0] >= x);
  if (next === 0) return line[0]![1];
  if (next < 0) return line.at(-1)![1];
  const [p, q] = [line[next - 1]!, line[next]!];
  return p[1] + (x - p[0]) / (q[0] - p[0]) * (q[1] - p[1]);
}
