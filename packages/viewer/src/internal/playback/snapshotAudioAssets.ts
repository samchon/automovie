import type { AutoMovieViewerAudio } from "../../audio/AutoMovieViewerAudio";

/**
 * Capture each referenced buffer and revision together, in cue order.
 * Reordering or replacing unrelated entries cannot change a pending mix.
 */
export function snapshotAudioAssets(
  { cues, decoded }: Pick<AutoMovieViewerAudio.IPlayCuesRequest, "cues" | "decoded">,
): Readonly<Record<string, AutoMovieViewerAudio.IDecoded>> {
  const snapshot: Record<string, AutoMovieViewerAudio.IDecoded> = Object.create(null);
  for (const { asset } of cues) {
    if (Object.hasOwn(snapshot, asset) || !Object.hasOwn(decoded, asset)) continue;
    const { buffer, digest } = decoded[asset]!;
    snapshot[asset] = { buffer, digest };
  }
  return snapshot;
}
