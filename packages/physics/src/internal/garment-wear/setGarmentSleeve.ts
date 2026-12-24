import { GARMENT_LANES } from "./GARMENT_LANES";
import type { GarmentPoint } from "./GarmentPoint";
import type { GarmentTubeSpot } from "./GarmentTubeSpot";
import type { IGarmentTube } from "./IGarmentTube";
import type { IGarmentWrap } from "./IGarmentWrap";

/**
 * Start each sleeve at the armhole of the wrapped trunk.
 *
 * Its first row is the trunk's armhole, its rows go evenly from there to the cuff
 * along the arm, and across the arm they change smoothly from the armhole to the tube.
 *
 * @reference Humanoit 0.2 (MIT), `src/clothing/night/checkShirt.js`, `cut`, the grid
 *   `sleeve`: `mix(root.x, join, v)` along the arm and `smooth(v / .27)` across it.
 */
export function setGarmentSleeve(
  { topology, placements, points, lanes, levels }: IGarmentWrap,
  around: "leftArm" | "rightArm",
  { axis, spot }: { axis: IGarmentTube["axis"]; spot: GarmentTubeSpot },
): void {
  const { panels, seams } = topology;
  const on = (draw: number): string | undefined => placements[panels[draw]!]!.around;
  const roots: { lane: number; level: number; root: GarmentPoint }[] = [];
  const pieces: Set<string> = new Set();
  for (const { a, b } of seams)
    for (const [k, first] of a.entries())
      for (const [trunk, own] of [[first, b[k]!], [b[k]!, first]] as const)
        if (on(trunk) === "trunk" && on(own) === around) {
          roots.push({
            lane: lanes[own]!,
            level: levels[own]!,
            root: points[trunk]!,
          });
          pieces.add(panels[own]!);
        }
  if (!roots.length) return;
  roots.sort((p, q) => p.lane - q.lane);
  const own: number[] = [...points.keys()].filter((i) =>
    pieces.has(panels[i]!),
  );
  const end: number = own.reduce(
    (far, i) => Math.max(far, levels[i]!),
    -Infinity,
  );
  for (const i of own) {
    const lane: number = lanes[i]!;
    const next: number = roots.findIndex((root) => root.lane >= lane);
    const [p, q] = next > 0
      ? [roots[next - 1]!, roots[next]!]
      : [roots.at(-1)!, roots[0]!];
    const span: number = q.lane - p.lane + (next > 0 ? 0 : GARMENT_LANES);
    const past: number = lane - p.lane + (lane < p.lane ? GARMENT_LANES : 0);
    const t: number = span > 0 ? past / span : 0;
    const root: GarmentPoint = mix(p.root, q.root, t);
    const start: number = p.level + t * (q.level - p.level);
    const v: number = Math.max(
      0,
      Math.min(1, (levels[i]! - start) / (end - start)),
    );
    // How far along the arm the armhole lies, and the row between it and the cuff.
    const { origin, along } = axis(0);
    const from: number = root.reduce(
      (sum, x, k) => sum + (x - origin[k]!) * along[k]!,
      0,
    );
    const level: number = from + v * (end - from);
    const share: number = Math.min(1, v / HEAD);
    const moved: GarmentPoint = [
      root[0] + (level - from) * along[0],
      root[1] + (level - from) * along[1],
      root[2] + (level - from) * along[2],
    ];
    points[i] = mix(moved, spot(level, lane), share * share * (3 - 2 * share));
  }
}

/** Share of a sleeve's length over which it leaves the armhole's shape for the arm's. */
const HEAD: number = 0.27;

function mix(a: GarmentPoint, b: GarmentPoint, t: number): GarmentPoint {
  return [
    a[0] + t * (b[0] - a[0]),
    a[1] + t * (b[1] - a[1]),
    a[2] + t * (b[2] - a[2]),
  ];
}
