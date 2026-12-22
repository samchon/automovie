import type { IAutoMovieGarmentTopology } from "@automovie/interface";

import type { GarmentPoint } from "./IGarmentTube";

/** A place on the neckline, with the trunk's outer normal and the way into its cloth. */
export interface IGarmentFoot {
  readonly foot: GarmentPoint;
  readonly normal: GarmentPoint;
  readonly inward: GarmentPoint;
}

/** The places that pieces are sewn to, along the chart's `x` of each. */
export interface IGarmentFeet {
  readonly panels: ReadonlyMap<string, readonly { readonly x: number; readonly value: IGarmentFoot }[]>;
  readonly add: (draw: number, value: IGarmentFoot) => void;

  /** The foot between the two sewn points beside a chart's `x`, null for a piece without any. */
  readonly at: (panel: string, x: number) => IGarmentFoot | null;
}

/** Collect the feet of the pieces that rise from the neckline. */
export function prepareGarmentFeet({ flat, panels }: Pick<IAutoMovieGarmentTopology, "flat" | "panels">): IGarmentFeet {
  const feet: Map<string, { x: number; value: IGarmentFoot }[]> = new Map();
  return {
    panels: feet,
    add: (draw, value) => {
      const line = feet.get(panels[draw]!) ?? [];
      feet.set(panels[draw]!, line);
      line.push({ x: flat[draw]!.x, value });
      line.sort((p, q) => p.x - q.x);
    },
    at: (panel, x) => {
      const line = feet.get(panel);
      if (!line) return null;
      const last = line.at(-1)!;
      const next: number = Math.max(1, line.findIndex((p) => p.x >= x));
      const [p, q] = x > last.x ? [last, last] : [line[next - 1]!, line[next] ?? last];
      const t: number = q.x > p.x ? Math.max(0, Math.min(1, (x - p.x) / (q.x - p.x))) : 0;
      return {
        foot: mixGarmentPoint(p.value.foot, q.value.foot, t),
        normal: mixGarmentPoint(p.value.normal, q.value.normal, t),
        inward: mixGarmentPoint(p.value.inward, q.value.inward, t),
      };
    },
  };
}

/** The point at a share of the way between two. */
export function mixGarmentPoint(a: GarmentPoint, b: GarmentPoint, t: number): GarmentPoint {
  return [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1]), a[2] + t * (b[2] - a[2])];
}

/** The point at a distance along a direction. */
export function moveGarmentPoint(a: GarmentPoint, way: GarmentPoint, by: number): GarmentPoint {
  return [a[0] + by * way[0], a[1] + by * way[1], a[2] + by * way[2]];
}
