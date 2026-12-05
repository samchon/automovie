import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

/** Reads a fixed floor polyline by horizontal arc length in metres. */
export class WalkPath {
  /**
   * The index of the segment that holds an arc length, the earlier one at a
   * shared point.
   */
  private readonly segmentAt: (s: number) => number;

  /**
   * Fixed differences and original cumulative-length spans, in point order.
   */
  private readonly segments: readonly ISegment[];

  /**
   * Total length, metres.
   */
  public readonly length: number;

  /**
   * Parameter points: The fixed floor points in order, world metres; keep them
   * unchanged until this path is released.
   */
  public constructor(points: readonly IAutoMovieVector3[]) {
    const cumulative: number[] = [0];
    for (let i: number = 1; i < points.length; i++)
      cumulative.push(
        cumulative[i - 1]! +
          Math.hypot(
            points[i]!.x - points[i - 1]!.x,
            points[i]!.z - points[i - 1]!.z,
          ),
      );
    this.length = cumulative.at(-1)!;
    this.segments = points
      .slice(1)
      .map((point: IAutoMovieVector3, i: number): ISegment => {
        const span: number = cumulative[i + 1]! - cumulative[i]!;
        return {
          from: points[i]!,
          start: cumulative[i]!,
          dx: point.x - points[i]!.x,
          dz: point.z - points[i]!.z,
          span,
          squared: span * span,
        };
      });
    this.segmentAt = AutoMovieEngineKeyframeSearch.prepareSegment(
      cumulative.length,
      (index: number): number => cumulative[index]!,
      "previous",
    );
  }

  /**
   * The point at an arc length, clamped to the ends.
   * Parameter s: Arc length, metres.
   * Returns: The floor point.
   */
  public at(s: number): IAutoMovieVector3 {
    const c: number = Math.min(this.length, Math.max(0, s));
    const segment: ISegment = this.segments[this.segmentAt(c)]!;
    const u: number =
      segment.span < 1e-12 ? 0 : (c - segment.start) / segment.span;
    return {
      x: segment.from.x + segment.dx * u,
      y: 0,
      z: segment.from.z + segment.dz * u,
    };
  }

  /**
   * The arc length of the polyline's point nearest a floor point: each
   * segment's closest point, the nearest of them, the first on a tie.
   * Parameter point: The floor point, world metres; `y` is not read.
   * Returns: Arc length, metres.
   */
  public nearest(point: IAutoMovieVector3): number {
    let best: number = 0;
    let least: number = Infinity;
    for (const segment of this.segments) {
      const a: IAutoMovieVector3 = segment.from;
      const span: number = segment.span;
      const u: number =
        span < 1e-12
          ? 0
          : Math.min(
              1,
              Math.max(
                0,
                ((point.x - a.x) * segment.dx + (point.z - a.z) * segment.dz) /
                  segment.squared,
              ),
            );
      const d: number = Math.hypot(
        a.x + segment.dx * u - point.x,
        a.z + segment.dz * u - point.z,
      );
      if (d < least) {
        least = d;
        best = segment.start + u * span;
      }
    }
    return best;
  }

  /**
   * The heading of the chord across an arc length's neighbourhood, degrees
   * about +Y (0 faces +Z).
   * Parameter width: Half the neighbourhood, metres.
   * Returns: The heading at an arc length, metres.
   */
  public prepareHeading(width: number): (s: number) => number {
    const w: number = Math.max(width, 1e-3);
    const span: number = 2 * w;
    return (s: number): number => {
      let lo: number = s - w;
      let hi: number = s + w;
      if (lo < 0) [lo, hi] = [0, span];
      if (hi > this.length)
        [lo, hi] = [Math.max(0, this.length - span), this.length];
      const a: IAutoMovieVector3 = this.at(lo);
      const b: IAutoMovieVector3 = this.at(hi);
      return (Math.atan2(b.x - a.x, b.z - a.z) * 180) / Math.PI;
    };
  }
}

/**
 * Exact fixed prerequisites for one original floor-path segment.
 */
interface ISegment {
  /**
   * The segment's first point, world metres.
   */
  from: IAutoMovieVector3;

  /**
   * The arc length at the segment's first point, metres.
   */
  start: number;

  /**
   * The segment's x extent, metres.
   */
  dx: number;

  /**
   * The segment's z extent, metres.
   */
  dz: number;

  /**
   * The segment's arc length, metres, as the difference of the cumulative
   * lengths at its ends.
   */
  span: number;

  /**
   * The arc length squared, square metres, the projection's denominator.
   */
  squared: number;
}
