import { AutoMovieEnginePlayback } from "@automovie/engine";
import type { IAutoMoviePlaybackLayer } from "@automovie/interface";

import type { IAutoMovieRenderDrawScene } from "../../draw/IAutoMovieRenderDrawScene";

/**
 * Plan outgoing and live transition layers in draw order.
 *
 * Return null for live-only placement. Refuse a required outgoing shot
 * without `seekShot`.
 */
export function planDrawLayers(
  name: string,
  scene: Pick<IAutoMovieRenderDrawScene, "sequence" | "cut" | "seekShot">,
  seconds: number,
): IAutoMoviePlaybackLayer[] | null {
  if (scene.sequence === undefined || scene.cut === undefined) return null;
  const layers: IAutoMoviePlaybackLayer[] = AutoMovieEnginePlayback.playbackLayersAt(
    scene.sequence,
    scene.cut,
    seconds,
  );
  if (layers.length === 1 && layers[0]!.live && layers[0]!.weight === 1)
    return null;
  const outgoing: IAutoMoviePlaybackLayer | undefined = layers.find(
    (layer: IAutoMoviePlaybackLayer): boolean => !layer.live,
  );
  if (outgoing !== undefined && scene.seekShot === undefined) {
    const kind: string =
      scene.sequence.shots[outgoing.entry + 1]?.transition?.kind ??
      "transition";
    throw new Error(
      `Subject "${name}" draws a ${kind} into sequence entry ${outgoing.entry + 1} at ${seconds} s, but supplies no seekShot to place the outgoing shot "${outgoing.shot}"`,
    );
  }
  return layers;
}
