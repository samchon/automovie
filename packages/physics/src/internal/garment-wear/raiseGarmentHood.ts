import type { IAutoMovieVector2 } from "@automovie/interface";

import type { GarmentPoint } from "./GarmentPoint";
import type { IGarmentWrap } from "./IGarmentWrap";
import { measureGarmentNormals } from "./measureGarmentNormals";
import { mixGarmentPoint as mix } from "./mixGarmentPoint";
import { moveGarmentPoint as move } from "./moveGarmentPoint";
import { prepareGarmentDistance } from "./prepareGarmentDistance";
import { prepareGarmentFeet } from "./prepareGarmentFeet";

/** Metres between two cloths that start on each other, the source's 2.5 mm per `layer`. */
const LAYER: number = 0.0025;
/** Metres between the head and the hood beside it, the source's `fit.offset` and its 2 mm. */
const OFFSET: number = 0.005;
/** Share of the way to the rim over which the hood leaves the neckline's shape, `smooth(v/.36)` of its sleeve. */
const ROOT: number = 0.36;
/** Metres from the seam of both halves over which they bend to meet, `arrangement`'s 100 mm. */
const BEND: number = 0.1;
/** How far the folded sheets part per metre of the way, so that the rim lies open behind the neck. */
const OPEN: number = 0.15;
/** Toward the wearer's back. */
const BACK: GarmentPoint = [0, 0, -1];
/**
 * Raise a hood from the neckline of the wrapped trunk.
 *
 * The first row of each half is the finished neckline. From there every line across the
 * hood runs down behind the neck, doubles over at its low point and comes back up
 * to the rim. The lines are longest behind and end in one point at the front. They
 * are as long as the cut, and lie on the wrapped trunk along its normal, as the pocket does.
 *
 * Around the head each half stands flat beside it. It leaves the neckline as the
 * sleeves leave the armhole, and both halves bend to meet as the front and the back
 * do at the shoulder.
 *
 * @reference Humanoit 0.2 (MIT), `src/clothing/night/hoodie.js`, `hoodHalf`: the hood
 *   behind the neck. The source draws its lines through points on its own body.
 * @reference GarmentCode d449629979 (MIT), `assets/garment_programs/collars.py`,
 *   `HoodPanel`: the hood around the head.
 * @reference Humanoit 0.2 (MIT), `src/clothing/pattern-fit.js`, `arrangement`: the bend.
 */
export function raiseGarmentHood(wrap: IGarmentWrap): void {
  const { topology, placements, meshes, joint, points } = wrap;
  const { flat, panels, particles, masses, seams, indices } = topology;
  const on = (draw: number) => placements[panels[draw]!]!;
  const isHood = (draw: number): boolean =>
    (on(draw).around === "nape" ||
      on(draw).around === "head") &&
      !on(draw).layer;
  const pairs = seams.flatMap(({ a, b }) =>
    a.flatMap((first, k) => [[first, b[k]!], [b[k]!, first]] as const),
  );
  const { normals, inward } = measureGarmentNormals(topology, points);
  const feet = prepareGarmentFeet(topology);
  const sewn: Set<number> = new Set();
  const other: Set<number> = new Set();
  for (const [below, own] of pairs) {
    if (!isHood(own)) continue;
    if (on(below).around === "trunk" && points[below]) {
      feet.add(own, {
        foot: points[below]!,
        normal: normals[below]!,
        inward: inward[below]!,
        lift: 0,
      });
      sewn.add(own);
    } else if (isHood(below)) other.add(own);
  }
  const wrapped: number[] = [];
  for (let f: number = 0; f < indices.length; f += 3) {
    const face: number[] = indices.slice(f, f + 3);
    if (face.every((i) => points[i] && !on(i).layer))
      wrapped.push(...face.map((
      i,
    ) => particles[i]!));
  }
  const cloth: Float64Array = new Float64Array(3 * masses.length);
  for (const [i, p] of points.entries()) if (p) cloth.set(p, 3 * particles[i]!);
  const below = prepareGarmentDistance(
    { positions: cloth, indices: wrapped },
    true,
  );
  const outlines: Map<string, IOutline> = new Map(
    [...feet.panels.keys()].map((id) => [id, readOutline(id)]),
  );

  for (const [i, p] of flat.entries()) {
    const outline = outlines.get(panels[i]!);
    if (!outline || !isHood(i)) continue;
    const line = feet.panels.get(panels[i]!)!;
    const [low, high] = [line[0]!.x, line.at(-1)!.x];
    const frontIsLow: boolean = outline.front.x === low;
    const nape = (frontIsLow ? line.at(-1)! : line[0]!).value;
    const front = (frontIsLow ? line[0]! : line.at(-1)!).value;
    const [bottom, behind, rim] = [outline.bottom, outline.back, outline.rim].map(
      (run) => distance(run, p),
    ) as [number, number, number];
    const v: number = bottom / (bottom + rim || 1);
    if (on(i).around === "head") {
      const root: GarmentPoint = feet.at(panels[i]!, p.x)!.value.foot;
      const side: number = Math.sign(
        line.reduce((sum, { value }) => sum + value.foot[0], 0),
      );
      const [x, y, z] = beside(
        p,
        outline.front,
        frontIsLow,
        front.foot,
        nape.foot,
        distance(outline.joined, p),
      );
      points[i] = mix(root, [side * x, y, z], smooth(v / ROOT));
      continue;
    }
    const ahead: number = Math.hypot(
      p.x - outline.front.x,
      p.y - outline.front.y,
    );
    const u: number = ahead / (ahead + behind);
    const { foot, normal, inward: down } = feet.at(
      panels[i]!,
      frontIsLow ? low + u * (high - low) : high - u * (high - low),
    )!.value;
    // A line's length grows from the front end to the seam behind.
    const length: number = u *
      outline.back.reduce((sum, [a, b]) => sum + Math.hypot(b.x - a.x, b.y - a.y), 0);
    const way: number = v * length;
    const depth: number = Math.min(way, length - way);
    // The lines turn to the back while they go down, so that beside the neck they stay off the arm.
    const place = walk(foot, unit(move(down, BACK, 1)), depth) ??
      { at: foot, normal };
    points[i] = move(place.at, place.normal, LAYER + OPEN * way);
  }
  hangStrings();

  /** Go a way along the wrapped cloth from a place on it. */
  function walk(
    from: GarmentPoint,
    toward: GarmentPoint,
    length: number,
  ): { at: GarmentPoint; normal: GarmentPoint } | null {
    const steps: number = Math.ceil(length / STEP);
    let place: { at: GarmentPoint; normal: GarmentPoint } | null = null;
    let way: GarmentPoint = toward;
    for (let k: number = 0; k < steps; ++k) {
      const { at, normal } = below(
        move(place?.at ?? from, way, length / steps),
      );
      place = { at, normal };
      way =
        unit(move(way, normal, -way.reduce((sum, v, axis) => sum + v * normal[axis]!, 0)));
    }
    return place;
  }

  /** The flat place of a hood's point beside the head, bent to the middle near a seam of both halves. */
  function beside(
    p: IAutoMovieVector2, start: IAutoMovieVector2, frontIsLow: boolean,
    front: GarmentPoint, nape: GarmentPoint, seam: number,
  ): GarmentPoint {
    const [x, y] = [(frontIsLow ? 1 : -1) * (p.x - start.x), p.y - start.y];
    const length: number = Math.hypot(nape[1] - front[1], nape[2] - front[2]);
    const [up, back] = [
      (nape[1] - front[1]) / length,
      (nape[2] - front[2]) / length,
    ];
    const head: number = joint("head")[1];
    let half: number = 0;
    const { positions } = meshes[0]!;
    for (let k: number = 0; k < positions.length; k += 3)
      if (positions[k +
        1]! > head)
        half = Math.max(half, Math.abs(positions[k]!));
    const h: number = Math.min(1, seam / BEND);
    // The chart's `x` runs from the front to the nape. `y` rises square to it.
    return [
      (half + OFFSET) * (1 - (1 - h) ** 2),
      front[1] + x * up - y * back,
      front[2] + x * back + y * up,
    ];
  }

  /**
   * Hang each string from its eyelet over the front, as `cordPath` of the source does: it
   * goes straight down from the eyelet, before the front at each height.
   */
  function hangStrings(): void {
    const strings: Map<string, { x: number; foot: GarmentPoint }[]> = new Map();
    for (const [above, own] of pairs)
      if (
        points[above] &&
        isHood(above) &&
        on(own).layer &&
        on(own).around === on(above).around
      ) {
        const line = strings.get(panels[own]!) ?? [];
        strings.set(panels[own]!, line);
        line.push({ x: flat[own]!.x, foot: points[above]! });
      }
    const faces: number[][] = [];
    for (let f: number = 0; f < indices.length; f += 3) {
      const face: number[] = indices.slice(f, f + 3);
      if (face.every((i) => points[i] && !strings.has(panels[i]!)))
        faces.push(face);
    }
    for (const [id, line] of strings) {
      line.sort((p, q) => p.x - q.x);
      const [a, b] = [line[0]!, line.at(-1)!];
      const middle: GarmentPoint = mix(a.foot, b.foot, 0.5);
      const way: number = b.foot[0] < a.foot[0] ? -1 : 1;
      const top: number = on(panels.indexOf(id)).pivot.y;
      for (const [i, { x, y }] of flat.entries()) {
        if (panels[i] !== id) continue;
        const down: number = top - y;
        if (down <= 0) {
          points[i] = mix(a.foot, b.foot, (x - a.x) / (b.x - a.x));
          continue;
        }
        const place: GarmentPoint = [
          middle[0] + way * (x - (a.x + b.x) / 2),
          middle[1] - down,
          middle[2],
        ];
        points[i] =
          [place[0], place[1], Math.max(place[2], depth(place) + 2 * LAYER)];
      }
    }

    /** Depth of the foremost cloth before a place. */
    function depth([x, y]: GarmentPoint): number {
      let found: number = -Infinity;
      for (const face of faces) {
        const [a, b, c] = face.map(
          (i) => points[i]!,
        ) as [GarmentPoint, GarmentPoint, GarmentPoint];
        const area: number = (b[0] -
          a[0]) * (c[1] -
          a[1]) -
          (b[1] -
          a[1]) * (c[0] -
          a[0]);
        const v: number = ((x -
          a[0]) * (c[1] -
          a[1]) -
          (y -
          a[1]) * (c[0] -
          a[0])) /
          area;
        const w: number = ((b[0] -
          a[0]) * (y -
          a[1]) -
          (b[1] -
          a[1]) * (x -
          a[0])) /
          area;
        if (v >= 0 && w >= 0 && v + w <= 1)
          found = Math.max(found, a[2] + v * (b[2] - a[2]) + w * (c[2] - a[2]));
      }
      return found;
    }
  }

  /** The runs of a half, from its boundary. */
  function readOutline(id: string): IOutline {
    const next: Map<number, number[]> = new Map();
    const sides: Map<string, [number, number]> = new Map();
    for (let f: number = 0; f < indices.length; f += 3)
      for (let k: number = 0; k < 3; ++k) {
        const [a, b] = [indices[f + k]!, indices[f + (k + 1) % 3]!];
        if (panels[a] !== id) continue;
        const key: string = a < b ? `${a} ${b}` : `${b} ${a}`;
        if (!sides.delete(key)) sides.set(key, [a, b]);
      }
    for (const [a, b] of sides.values())
      for (
      const [p, q] of
      [[a, b], [b, a]] as const
    )
      next.set(p, [...(next.get(p) ?? []), q]);
    const line = feet.panels.get(id)!;
    const [first, last] = [line[0]!, line.at(-1)!];
    const front = first.value.foot[2] > last.value.foot[2] ? first : last;
    const nape: number = [...sewn].find(
      (i) => panels[i] === id && flat[i]!.x === (front === first ? last : first).x,
    )!;
    // The seam of both halves, from the nape on.
    const behind: Set<number> = new Set([nape]);
    for (const i of behind)
      for (const k of next.get(i)!)
      if (
      other.has(k) &&
      !sewn.has(k)
    )
      behind.add(k);
    const outline: IOutline = {
      bottom: [],
      back: [],
      joined: [],
      rim: [],
      front: flat[[...sewn].find((i) => panels[i] === id && flat[i]!.x === front.x)!]!,
    };
    for (const [a, b] of sides.values()) {
      const side: Side = [flat[a]!, flat[b]!];
      (sewn.has(a) && sewn.has(b) ? outline.bottom : behind.has(a) && behind.has(b) ? outline.back : outline.rim).push(
        side,
      );
      if (other.has(a) && other.has(b)) outline.joined.push(side);
    }
    return outline;
  }
}

/** Metres between two places on the way along the cloth. */
const STEP: number = 0.01;
/** A piece's runs in the chart, each as pairs of points. */
interface IOutline {
  readonly bottom: Side[];
  /** Sewn to the other half behind, from the nape over the crown. */
  readonly back: Side[];
  /** All that is sewn to the other half, a closed front below the rim as well. */
  readonly joined: Side[];
  readonly rim: Side[];
  /** The front end of the neckline. */
  readonly front: IAutoMovieVector2;
}

type Side = readonly [IAutoMovieVector2, IAutoMovieVector2];

/** Distance in the chart from a point to a run. */
function distance(run: readonly Side[], p: IAutoMovieVector2): number {
  return run.reduce((least, [a, b]) => {
    const [x, y] = [b.x - a.x, b.y - a.y];
    const t: number = Math.max(
      0,
      Math.min(1, ((p.x - a.x) * x + (p.y - a.y) * y) / (x * x + y * y)),
    );
    return Math.min(least, Math.hypot(a.x + t * x - p.x, a.y + t * y - p.y));
  }, Infinity);
}

function smooth(t: number): number {
  const s: number = Math.max(0, Math.min(1, t));
  return s * s * (3 - 2 * s);
}

function unit(v: GarmentPoint): GarmentPoint {
  const length: number = Math.hypot(...v);
  return [v[0] / length, v[1] / length, v[2] / length];
}
