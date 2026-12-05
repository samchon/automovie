import { AutoMovieEngineMath, AutoMovieEnginePlayback } from "@automovie/engine";
import type { IAutoMoviePlaybackEntry, IAutoMoviePlaybackLayer } from "@automovie/interface";
import type { IAutoMovieRenderDrawScene } from "../../draw/IAutoMovieRenderDrawScene";

/**
 * Place a film layer on its own entry clock.
 *
 * Use `seek` within the live span and `seekShot` for handles. Without
 * `seekShot`, hold the nearest live second when outside the span.
 */
export async function placeAutoMovieDrawLayer(
  name: string,
  scene: Pick<IAutoMovieRenderDrawScene, "cut" | "seek" | "seekShot">,
  layer: Pick<IAutoMoviePlaybackLayer, "entry" | "shot"> | null,
  seconds: number,
): Promise<void> {
  const entries: readonly IAutoMoviePlaybackEntry[] | undefined =
    scene.cut?.entries;
  if (layer === null || entries === undefined) return scene.seek(seconds);
  const entry: IAutoMoviePlaybackEntry | undefined = entries[layer.entry];
  if (entry === undefined)
    throw new Error(
      `Subject "${name}" has no sequence entry ${layer.entry} to place the shot "${layer.shot}" as`,
    );
  if (
    seconds >= entry.start &&
    AutoMovieEnginePlayback.playbackEntryAt(entries, seconds).entry === layer.entry
  )
    return scene.seek(seconds);
  if (scene.seekShot !== undefined)
    return scene.seekShot(
      layer.shot,
      AutoMovieEnginePlayback.playbackEntryTime(entry, seconds),
      seconds,
    );

  // The live span ends where the next entry starts; the last entry's never.
  const next: number =
    entries[layer.entry + 1]?.start ?? Number.POSITIVE_INFINITY;
  return scene.seek(
    seconds < entry.start ? entry.start : Math.max(entry.start, below(next)),
  );
}

/**
 * The largest double below a positive finite `value`, the last second before
 * it; `value` itself for zero. The last entry's infinite next start, which no
 * second reaches, reads the largest finite second.
 */
function below(value: number): number {
  if (value <= 0) return value;
  if (value === Infinity) return Number.MAX_VALUE;
  return AutoMovieEngineMath.adjacentFloat64(value, false);
}
