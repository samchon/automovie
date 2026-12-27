import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieGarmentPanel,
  IAutoMovieGarmentPattern,
  IAutoMovieVector2,
} from "@automovie/interface";

/** Read the fabric and its grain once for the open and sewn charts of one cut. */
export function prepareGarmentPanels(
  pattern: IAutoMovieGarmentPattern,
): ReadonlyMap<string, IPanel> {
  const pieces: Map<string, IPanel> = new Map();
  for (const { id, fabric, grain: { x, y } } of pattern.panels) {
    // Keep the sheet's original rounding. The strain measurement also
    // admits directions whose squares underflow or overflow.
    const length: number = Math.sqrt(x * x + y * y);
    let direction: IAutoMovieVector2 | null | undefined;
    pieces.set(id, {
      fabric, x: x / length, y: y / length,
      get direction(): IAutoMovieVector2 | null {
        if (direction === undefined) {
          const size: number = AutoMovieGeometryMath.hypot(x, y);
          // Detect overflow of the grain length before normalizing it.
          direction = size > 0 && size < Infinity ? { x: x / size, y: y / size } : null;
        }
        return direction;
      },
    });
  }
  return pieces;
}

interface IPanel extends IAutoMovieVector2 {
  readonly fabric: IAutoMovieGarmentPanel["fabric"];
  readonly direction: IAutoMovieVector2 | null;
}
