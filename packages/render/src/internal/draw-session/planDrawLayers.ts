import { AutoMovieEnginePlayback } from "@automovie/engine";
import type { IAutoMoviePlaybackLayer } from "@automovie/interface";
import type { IAutoMovieRenderDrawScene } from "../../draw/IAutoMovieRenderDrawScene";

/**
 * Return the layers a film picture composites at a second, outgoing first, or
 * null for the live placement alone. The result comes from engine
 * playbackLayersAt on the subject's sequence and cut. It is null when either
 * is absent and outside a transition, where one live layer has weight 1.
 *
 * If an outgoing layer needs placing and the subject has no seekShot, this
 * throws an error naming the subject, second, entry, transition kind and
 * missing placer.
 *
 * @param name The subject's name, included in placement errors.
 * @param scene The subject's sequence, cut and optional seekShot.
 * @param seconds The second drawn on the playback clock.
 * @returns Transition layers, or null for a single live placement.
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
