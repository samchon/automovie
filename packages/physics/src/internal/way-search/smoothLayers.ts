import type { IWayFound } from "./IWayFound";
import type { IWayLayer } from "./IWayLayer";
import type { IWaySearch } from "./IWaySearch";
import { WAY_STEPS } from "./WAY_STEPS";
import { holdLayer } from "./holdLayer";
import { smoothFromBreaches } from "./smoothFromBreaches";

/** Share of a step by which the smooth way may leave a layer that is held. */
const STRAY: number = 1 / 8;

/**
 * Lay a smooth departure along a way through layers of time.
 *
 * First it passes only the poses that are furthest from the declared way, which bends it
 * least. When that leads nowhere, it is held at the layers at which the way turns, and
 * then at every layer.
 *
 * @returns `null` when none of them keeps what is asked.
 */
export function smoothLayers(
  search: IWaySearch,
  layers: readonly IWayLayer[],
): IWayFound | null {
  const far: readonly number[] = layers.map(({ steps }) =>
    steps.reduce((sum, step) => sum + step ** 2, 0),
  );
  // Both ends of a stretch at the same distance count, and none within it.
  const furthest: readonly IWayLayer[] = layers.filter((_, k) =>
    far[k]! > 0 && far[k]! >= far[k - 1]! && far[k]! >= far[k + 1]! && (far[k]! > far[k - 1]! || far[k]! > far[k + 1]!));
  if (furthest.length === 0) return null;
  const direct: IWayFound | null = smoothFromBreaches(
    search,
    furthest.map(({ site: { share }, pose }) => {
      const slope: Float64Array = pose.map(
        (value, k) => value / search.ease[k]!,
      );
      return {
        share,
        slope,
        least: slope.reduce((sum, value, k) => sum + value * pose[k]!, 0),
      };
    }),
    null,
    Infinity,
  );
  if (direct !== null) return direct;

  const inner: readonly IWayLayer[] = layers.slice(1, -1);
  const turning: readonly IWayLayer[] = inner.filter(({ steps }, k) =>
    steps.some(
      (step, way) => step - layers[k]!.steps[way]! !== layers[k + 2]!.steps[way]! - step,
    ),
  );
  for (const held of [turning, inner]) {
    const found: IWayFound | null = smoothFromBreaches(
      search,
      held.flatMap((layer) =>
        holdLayer(search, layer, (STRAY * layer.site.extent) / WAY_STEPS),
      ),
      null,
      Infinity,
    );
    if (found !== null) return found;
  }
  return null;
}
