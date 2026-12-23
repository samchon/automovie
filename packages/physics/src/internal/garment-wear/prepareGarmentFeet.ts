import type { IAutoMovieGarmentTopology } from "@automovie/interface";

import type { IGarmentFoot } from "./IGarmentFoot";
import { mixGarmentPoint } from "./mixGarmentPoint";

/** The places that pieces are sewn to, along the chart's `x` of each. */
interface IGarmentFeet {
  readonly panels: ReadonlyMap<string, readonly IGarmentSewnPoint[]>;
  readonly add: (draw: number, value: IGarmentFoot) => void;

  /** The foot between the two sewn points beside a chart's `x`, null for a piece without any. */
  readonly at: (panel: string, x: number) => Omit<IGarmentSewnPoint, "x"> | null;
}

/** A sewn point of a piece's chart. */
interface IGarmentSewnPoint {
  readonly x: number;
  readonly y: number;
  readonly value: IGarmentFoot;
}

/** Collect the feet of the pieces that rise from the neckline. */
export function prepareGarmentFeet({ flat, panels }: Pick<IAutoMovieGarmentTopology, "flat" | "panels">): IGarmentFeet {
  const feet: Map<string, IGarmentSewnPoint[]> = new Map();
  return {
    panels: feet,
    add: (draw, value) => {
      const line = feet.get(panels[draw]!) ?? [];
      feet.set(panels[draw]!, line);
      line.push({ ...flat[draw]!, value });
      line.sort((p, q) => p.x - q.x);
    },
    at: (panel, x) => {
      const line = feet.get(panel);
      if (!line) return null;
      const last = line.at(-1)!;
      const next: number = Math.max(1, line.findIndex((p) => p.x >= x));
      const [p, q] = x > last.x ? [last, last] : [line[next - 1]!, line[next] ?? last];
      const t: number = q.x > p.x ? Math.max(0, Math.min(1, (x - p.x) / (q.x - p.x))) : 0;
      return { y: p.y + t * (q.y - p.y), value: {
        foot: mixGarmentPoint(p.value.foot, q.value.foot, t),
        normal: mixGarmentPoint(p.value.normal, q.value.normal, t),
        inward: mixGarmentPoint(p.value.inward, q.value.inward, t),
        lift: p.value.lift + t * (q.value.lift - p.value.lift),
      } };
    },
  };
}
