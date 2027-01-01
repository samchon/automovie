import { AutoMovieGeometryVector3 } from "@automovie/geometry";

import type { AutoMoviePhysicsImpact } from "../../services/AutoMoviePhysicsImpact";
import type { IImpactSystem } from "./IImpactSystem";
import type { IImpactTouch } from "./IImpactTouch";
import { STILL } from "./STILL";

/**
 * Read what one touch did.
 *
 * The mass that both sides show is unbounded where neither can answer. A pair that
 * passes shows none.
 *
 * @param system The free rows with their speeds afterwards.
 * @param closing Speed of approach before.
 * @param mobility Speed along the normal for a unit push, 0 where nothing answers.
 * @param amounts Push along each row.
 * @param outside The sticking impulse provably exceeds the friction disk,
 *   even if cancellation rounded both measured slip components to zero.
 */
export function readImpactTouch(
  { source: { response }, row, axes: [normal, first, second] }: IImpactTouch,
  { speeds, scales }: IImpactSystem,
  closing: number,
  mobility: number,
  amounts: Float64Array,
  outside = false,
): AutoMoviePhysicsImpact.ITouched {
  const [push, x, y] = amounts.subarray(row, row + 3);
  const slides: boolean = outside || [row + 1, row + 2].some(
    (across) => Math.abs(speeds[across]) > STILL * scales[across],
  );
  const mass: number = response ? 1 / mobility : 0;
  return {
    impulse: AutoMovieGeometryVector3.addScaled(AutoMovieGeometryVector3.addScaled(AutoMovieGeometryVector3.scale(normal, push), first, x), second, y),
    speed: closing,
    slip: AutoMovieGeometryVector3.addScaled(AutoMovieGeometryVector3.scale(first, speeds[row + 1]), second, speeds[row + 2]),
    kind: push > 0 ? (slides ? "slides" : "sticks") : "none",
    mass,
    // Half a swing of the mass on the spring of both materials.
    lasts: push > 0 && response?.compliance ? Math.PI * Math.sqrt(mass * response.compliance) : null,
  };
}
