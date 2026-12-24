import type { IAutoMovieGarmentTopology } from "@automovie/interface";

import type { GarmentPoint } from "./GarmentPoint";
import type { IGarmentFoot } from "./IGarmentFoot";
import { mixGarmentPoint } from "./mixGarmentPoint";
import { moveGarmentPoint } from "./moveGarmentPoint";

/** Collect the feet of the pieces that rise from the neckline. */
export function prepareGarmentFeet(
  { flat, panels }: Pick<IAutoMovieGarmentTopology, "flat" | "panels">,
): IGarmentFeet {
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
      const next: number = Math.max(
        1,
        line.findIndex((p) => p.x >= x),
      );
      const [p, q] = x > last.x
        ? [last, last]
        : [line[next - 1]!, line[next] ?? last];
      const t: number = q.x > p.x
        ? Math.max(0, Math.min(1, (x - p.x) / (q.x - p.x)))
        : 0;
      const first = line[0]!;
      const [end, before] = x > last.x
        ? [last, line.at(-2) ?? last]
        : [first, line[1] ?? first];
      const over: number = x > last.x ? x - last.x : Math.max(0, first.x - x);
      const stretch: GarmentPoint = moveGarmentPoint(
        end.value.foot,
        before.value.foot,
        -1,
      );
      const past: GarmentPoint = over
        ? mixGarmentPoint(
            [0, 0, 0],
            stretch,
            over / (Math.hypot(...stretch) || 1),
          )
        : [0, 0, 0];
      return {
        past,
        y: p.y + t * (q.y - p.y),
        value: {
          foot: mixGarmentPoint(p.value.foot, q.value.foot, t),
          normal: mixGarmentPoint(p.value.normal, q.value.normal, t),
          inward: mixGarmentPoint(p.value.inward, q.value.inward, t),
          lift: p.value.lift + t * (q.value.lift - p.value.lift),
        },
      };
    },
  };
}

/** The places that pieces are sewn to, along the chart's `x` of each. */
interface IGarmentFeet {
  readonly panels: ReadonlyMap<string, readonly IGarmentSewnPoint[]>;
  readonly add: (draw: number, value: IGarmentFoot) => void;

  /**
   * The foot between the two sewn points beside a chart's `x`, null for a piece without any.
   * Past an end it is that end's, and `past` is the way from there on, along the last
   * stretch of the sewn edge.
   */
  readonly at: (
    panel: string,
    x: number,
  ) => Omit<IGarmentSewnPoint, "x"> & { readonly past: GarmentPoint } | null;
}

/** A sewn point of a piece's chart. */
interface IGarmentSewnPoint {
  readonly x: number;
  readonly y: number;
  readonly value: IGarmentFoot;
}
