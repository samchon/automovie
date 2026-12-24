import { GARMENT_LANES } from "./GARMENT_LANES";
import type { GarmentPoint } from "./GarmentPoint";
import type { IGarmentOutline } from "./IGarmentOutline";
import type { IGarmentTube } from "./IGarmentTube";
import type { IGarmentWrap } from "./IGarmentWrap";
import { laneGarmentOutline } from "./laneGarmentOutline";
import { outlineGarmentSection } from "./outlineGarmentSection";
import { prepareGarmentTube } from "./prepareGarmentTube";
import { runGarmentOutline } from "./runGarmentOutline";
import { spotGarmentOutline } from "./spotGarmentOutline";
import { standGarment } from "./standGarment";

/** Metres between the body and the cloth that starts on it. */
const OFFSET: number = 0.005;
/** Share of the rise at which the cloth begins to turn from the hips to the legs. */
const HIP: number = 0.65;
/** Metres from the centre seam over which the cloth leaves the middle of the body. */
const FLY: number = 0.062;
/** Metres below the fork over which the inseam goes from the middle to the leg. */
const FORK: number = 0.028;
/** Metres below the start of that turn where the depth begins to follow. */
const DEEP: number = 0.04;

const SIDES = ["left", "right"] as const;
const QUARTER: number = GARMENT_LANES / 4;

/**
 * Wrap the quarters of trousers around the hips and both legs.
 *
 * Above the fork each quarter goes from the centre seam to the side, and below it
 * from the inseam. Between the two the cloth past the centre turns under the body
 * into the inseam, and the centre seam stays in the middle, where both sides meet.
 * The cloth outside a dart lies as much farther in as the dart is open at its level.
 *
 * @reference Humanoit 0.2 (MIT), `src/clothing/trousers.js`, `trouserLayout`. The
 *   source draws round sections of measured size. Ours are the body's own outlines,
 *   as far off it as the cloth is wider.
 */
export function rollGarmentLegs(
  { topology, placements, meshes, joint, points }: IGarmentWrap,
): void {
  const { flat, panels } = topology;
  const across = (i: number): Edge => {
    const [x, y] = standGarment(
      placements[panels[i]!]!,
      flat[i]!.x,
      flat[i]!.y,
    );
    return [placements[panels[i]!]!.around === "leftLeg" ? x : -x, y];
  };
  const rise = (p: Edge, q: Edge): number => p[1] - q[1];
  const own: number[] = [...flat.keys()].filter((i) => {
    const { around } = placements[panels[i]!]!;
    return around === "leftLeg" || around === "rightLeg";
  });
  const heights: number[] = own.map((i) => across(i)[1]);
  const low: number = heights.reduce((a, b) => Math.min(a, b));
  const high: number = heights.reduce((a, b) => Math.max(a, b));

  const quarters: Map<string, IQuarter> = new Map();
  for (const i of own) if (!quarters.has(panels[i]!)) {
    const { around, translation } = placements[panels[i]!]!;
    const mine: number[] = own.filter((k) => panels[k] === panels[i]);
    quarters.set(panels[i]!, {
      side: around === "leftLeg" ? "left" : "right",
      front: translation.z > 0,
      fork: translation.y,
      middle: mine.reduce((sum, k) => sum + across(k)[0], 0) / mine.length,
      inner: [],
      outer: [],
      darts: [],
    });
  }
  for (const { a, b } of topology.seams) {
    const quarter: IQuarter | undefined = quarters.get(panels[a[0]!]!);
    if (quarter && panels[a[0]!] === panels[b[0]!])
      quarter.darts.push([a.map(across).sort(rise), b.map(across).sort(rise)]);
  }
  /** A place with the darts of its quarter closed. */
  const closed = (i: number): Edge => {
    const [aside, level] = across(i);
    let shut: number = aside;
    for (const [a, b] of quarters.get(panels[i]!)!.darts) {
      if (level < a[0]![1]) continue;
      const [p, q] = [read(a, level), read(b, level)];
      shut -= Math.max(0, Math.min(aside, Math.max(p, q)) - Math.min(p, q));
    }
    return [shut, level];
  };
  // The seams bound each quarter: the centre seam and the inseam within, the side seam without.
  for (const { a, b } of topology.seams)
    if (panels[a[0]!] !== panels[b[0]!]) for (const run of [a, b]) {
      const quarter: IQuarter | undefined = quarters.get(panels[run[0]!]!);
      if (!quarter) continue;
      const line = run.map((i) => closed(i));
      const inside: boolean = line.reduce((sum, [aside]) => sum + aside, 0) <
        quarter.middle * line.length;
      (inside ? quarter.inner : quarter.outer).push(...line);
    }
  const all: readonly IQuarter[] = [...quarters.values()];
  for (const { inner, outer } of all)
    for (const line of [inner, outer]) line.sort(rise);
  const waist: number = high;
  /** Where the turn from the hips to the legs begins. */
  const turning = (fork: number): number => waist + HIP * (fork - waist);
  /** Edge of a quarter at the centre, which the cloth past it does not move. */
  const centre = (quarter: IQuarter, level: number): number => read(
    quarter.inner,
    Math.max(level, turning(quarter.fork)),
  );

  const lowest: number = all.reduce(
    (least, { fork }) => Math.min(least, fork),
    Infinity,
  );
  const highest: number = all.reduce(
    (most, { fork }) => Math.max(most, turning(fork)),
    -Infinity,
  );
  const hips = prepareRings(
    prepareGarmentTube({
      around: "hips",
      meshes,
      joint,
      from: lowest,
      to: high,
    }),
    (level) =>
      all.reduce(
        (sum, quarter) => sum + read(quarter.outer, level) - centre(quarter, level),
        0,
      ),
  );
  const legs = Object.fromEntries(
    SIDES.map((side) => {
      const pair = all.filter((quarter) => quarter.side === side);
      return [
        side,
        pair.length
          ? prepareRings(
              prepareGarmentTube({
                around: `${side}Leg`,
                meshes,
                joint,
                from: low,
                to: highest,
              }),
              (level) =>
                pair.reduce(
                  (sum, { inner, outer }) => sum + read(outer, level) - read(inner, level),
                  0,
                ),
            )
          : null,
      ];
    }),
  ) as Record<(typeof SIDES)[number], ReturnType<typeof prepareRings> | null>;

  for (const i of own) {
    const quarter: IQuarter = quarters.get(panels[i]!)!;
    const { side, front, fork, inner, outer } = quarter;
    const [aside, level] = closed(i);
    const [from, to] = [read(inner, level), read(outer, level)];
    const start: number = centre(quarter, level);
    // The side seam lies at the lane of the wearer's left or right, the crease before or behind it.
    const seam: number = side === "left" ? 0 : 2 * QUARTER;
    const crease: number = front
      ? QUARTER
      : side === "left"
        ? -QUARTER
        : 3 * QUARTER;
    const pelvis: GarmentPoint = hips(
      level,
      crease,
      seam,
      share(aside, start, to),
    );
    const leg: GarmentPoint = legs[side]!(
      level,
      2 * crease - seam,
      seam,
      share(aside, from, to),
    );
    const [begin, end] = [turning(fork), fork];
    const fly: number = share(aside, from, from + FLY);
    const wide: number = leg[0] *
      (fly +
      (1 -
      fly) * share(level, fork, fork - FORK));
    const [turn, deep] = [
      smooth(share(level, begin, end)),
      smooth(share(level, begin - DEEP, end)),
    ];
    points[i] = [
      pelvis[0] + turn * (wide - pelvis[0]),
      level,
      pelvis[2] + deep * (leg[2] - pelvis[2]),
    ];
  }
}

/** A place on an edge: how far outward from the middle of the garment, and its level. */
type Edge = readonly [aside: number, level: number];

/** One quarter of the trousers with its edges, sorted by level. */
interface IQuarter {
  readonly side: (typeof SIDES)[number];
  readonly front: boolean;
  readonly fork: number;
  /** Mean distance of its cloth. */
  readonly middle: number;
  readonly inner: Edge[];
  readonly outer: Edge[];
  /** Both legs of each of its darts. */
  readonly darts: (readonly [Edge[], Edge[]])[];
}

/**
 * Draw the sections of a tube as long as the cloth around them.
 *
 * @param width Length of all the cloth around the tube at a level.
 * @returns The place at a level and a share of the way from one lane to another.
 */
function prepareRings(
  { axis, rows }: IGarmentTube,
  width: (level: number) => number,
): (level: number, from: number, to: number, share: number) => GarmentPoint {
  const rings: IGarmentOutline[] = rows.map((row) => {
    const girth: number = outlineGarmentSection(row, 0).cumulative[GARMENT_LANES]!;
    return outlineGarmentSection(
      row,
      Math.max(OFFSET, (width(row.level) - girth) / (2 * Math.PI)),
    );
  });
  const [first, last] = [rows[0]!.level, rows.at(-1)!.level];
  return (level, from, to, along) => {
    const at: number = Math.max(0, Math.min(1, (level - first) / (last - first))) *
      (rows.length -
      1);
    const k: number = Math.min(rows.length - 2, Math.floor(at));
    const [a, b] = [rings[k]!, rings[k + 1]!].map((ring) => {
      const start: number = runGarmentOutline(ring, from);
      return spotGarmentOutline(
        ring,
        laneGarmentOutline(
          ring,
          start + along * (runGarmentOutline(ring, to) - start),
        ),
      );
    }) as [readonly [number, number], readonly [number, number]];
    const { origin } = axis(level);
    return [
      origin[0] + a[0] + (at - k) * (b[0] - a[0]),
      level,
      origin[2] + a[1] + (at - k) * (b[1] - a[1]),
    ];
  };
}

/** Where an edge lies at a level, straight on beyond its ends. */
function read(line: readonly Edge[], level: number): number {
  const next: number = line.findIndex((edge) => edge[1] >= level);
  if (next <= 0) return (next === 0 ? line[0]! : line.at(-1)!)[0];
  const [p, q] = [line[next - 1]!, line[next]!];
  return p[0] + (level - p[1]) / (q[1] - p[1]) * (q[0] - p[0]);
}

/** Share of the way from one value to another, held to its ends. */
function share(value: number, from: number, to: number): number {
  return Math.max(0, Math.min(1, (value - from) / (to - from)));
}

function smooth(t: number): number {
  return t * t * (3 - 2 * t);
}
